import {
  feedbackFromRow,
  offerFromRow,
  offerToRow,
  type FeedbackRow,
  type OfferRow,
} from '@/lib/repo/supabase-mappers';
import { unwrap, unwrapAll, type LiveContext } from '@/lib/repo/supabase-shop';
import type { OrderRepository } from '@/lib/repo/types';
import { OrderFeedbackInputSchema, ShopOfferInputSchema } from '@/lib/schemas';
import type { ShopSettings } from '@/lib/types';
import { newUuid } from '@/lib/uuid';

type ExtraMethods = Pick<
  OrderRepository,
  | 'getSettings'
  | 'setTakingOrders'
  | 'listOffers'
  | 'upsertOffer'
  | 'toggleOffer'
  | 'deleteOffer'
  | 'listFeedback'
  | 'getFeedbackForOrder'
  | 'submitFeedback'
  | 'markFeedbackGoogleClicked'
  | 'listBestsellers'
>;

const OFFER_COLUMNS = 'offer_id, active, details, created_at';

type SettingsRow = { taking_orders: boolean; chime: boolean } | null;

const settingsFromRow = (slug: string, row: SettingsRow): ShopSettings =>
  // A shop without a settings row takes orders, matching the column default and demo mode.
  row ? { shopSlug: slug, takingOrders: row.taking_orders, chime: row.chime } : { shopSlug: slug, takingOrders: true };

/**
 * Settings, offers and feedback. Staff use the tables under RLS. Customers reach feedback only
 * through the token-checked functions of migration 0003, never the feedback table.
 */
export function createExtraMethods({ client, lookup, notify }: LiveContext): ExtraMethods {
  return {
    async getSettings(slug) {
      const shopId = await lookup.id(slug);
      const row = unwrap(
        'getSettings',
        await client.from('shop_settings').select('taking_orders, chime').eq('shop_id', shopId).maybeSingle(),
      );
      return settingsFromRow(slug, row as SettingsRow);
    },

    async setTakingOrders(slug, takingOrders) {
      const shopId = await lookup.id(slug);
      const row = unwrap(
        'setTakingOrders',
        await client
          .from('shop_settings')
          .update({ taking_orders: takingOrders })
          .eq('shop_id', shopId)
          .select('taking_orders, chime')
          .maybeSingle(),
      );
      if (!row) throw new Error(`No settings row for ${slug}. Run npm run seed.`);
      notify(slug);
      return settingsFromRow(slug, row as SettingsRow);
    },

    async listOffers(slug) {
      const shopId = await lookup.id(slug);
      const rows = unwrap(
        'listOffers',
        await client.from('offers').select(OFFER_COLUMNS).eq('shop_id', shopId).order('created_at', { ascending: false }),
      );
      return ((rows ?? []) as OfferRow[]).map((row) => offerFromRow(row, slug));
    },

    async upsertOffer(slug, input) {
      const parsed = ShopOfferInputSchema.parse(input);
      const shopId = await lookup.id(slug);
      const row = unwrap(
        'upsertOffer',
        await client
          .from('offers')
          .upsert(
            { ...offerToRow({ ...parsed, id: parsed.id ?? newUuid() }), shop_id: shopId },
            { onConflict: 'shop_id,offer_id' },
          )
          .select(OFFER_COLUMNS)
          .single(),
      );
      notify(slug);
      return offerFromRow(row as OfferRow, slug);
    },

    async toggleOffer(slug, offerId, active) {
      const shopId = await lookup.id(slug);
      const row = unwrap(
        'toggleOffer',
        await client
          .from('offers')
          .update({ active })
          .eq('shop_id', shopId)
          .eq('offer_id', offerId)
          .select(OFFER_COLUMNS)
          .maybeSingle(),
      );
      if (!row) throw new Error(`Offer not found: ${offerId}`);
      notify(slug);
      return offerFromRow(row as OfferRow, slug);
    },

    async deleteOffer(slug, offerId) {
      const shopId = await lookup.id(slug);
      unwrap('deleteOffer', await client.from('offers').delete().eq('shop_id', shopId).eq('offer_id', offerId));
      notify(slug);
    },

    async listFeedback(slug) {
      const shopId = await lookup.id(slug);
      const rows = await unwrapAll('listFeedback', (from, to) =>
        client
          .from('feedback')
          .select('*')
          .eq('shop_id', shopId)
          .order('created_at', { ascending: false })
          .order('id')
          .range(from, to),
      );
      return (rows as FeedbackRow[]).map((row) => feedbackFromRow(row, slug));
    },

    async getFeedbackForOrder(slug, orderCode, accessToken) {
      const code = orderCode.trim().toUpperCase();
      if (!code) return null;
      if (accessToken !== undefined) {
        if (!accessToken) return null;
        const data = unwrap(
          'getFeedbackForOrder',
          await client.rpc('get_feedback_for_customer', { p_slug: slug, p_code: code, p_token: accessToken }),
        );
        return data ? feedbackFromRow(data as FeedbackRow, slug) : null;
      }
      const shopId = await lookup.id(slug);
      const row = unwrap(
        'getFeedbackForOrder',
        await client.from('feedback').select('*').eq('shop_id', shopId).eq('order_code', code).maybeSingle(),
      );
      return row ? feedbackFromRow(row as FeedbackRow, slug) : null;
    },

    async submitFeedback(slug, input, accessToken) {
      if (!accessToken) {
        throw new Error('Feedback can only be sent from your order link. Open the link from your order message.');
      }
      const parsed = OrderFeedbackInputSchema.parse(input);
      const data = unwrap(
        'submitFeedback',
        await client.rpc('submit_feedback_for_customer', {
          p_slug: slug,
          p_code: parsed.orderCode,
          p_token: accessToken,
          p_details: { rating: parsed.rating, tags: parsed.tags, comment: parsed.comment },
        }),
      );
      if (!data) throw new Error('We could not find this order. Open the link from your order message.');
      notify(slug);
      return feedbackFromRow(data as FeedbackRow, slug);
    },

    async markFeedbackGoogleClicked(slug, feedbackId, accessToken) {
      if (accessToken) {
        unwrap(
          'markFeedbackGoogleClicked',
          await client.rpc('mark_feedback_google_clicked_for_customer', {
            p_slug: slug,
            p_feedback_id: feedbackId,
            p_token: accessToken,
          }),
        );
        return;
      }
      const shopId = await lookup.id(slug);
      const row = unwrap(
        'markFeedbackGoogleClicked',
        await client.from('feedback').select('details').eq('shop_id', shopId).eq('id', feedbackId).maybeSingle(),
      );
      if (!row) return;
      const details = { ...(row.details as Record<string, unknown>), googleClicked: true };
      unwrap(
        'markFeedbackGoogleClicked',
        await client.from('feedback').update({ details }).eq('shop_id', shopId).eq('id', feedbackId),
      );
    },

    async listBestsellers(slug) {
      // Ids only (migration 0010): customers never read orders or counts.
      const data = unwrap('listBestsellers', await client.rpc('get_bestsellers', { p_slug: slug }));
      return Array.isArray(data) ? data.filter((id): id is string => typeof id === 'string') : [];
    },
  };
}
