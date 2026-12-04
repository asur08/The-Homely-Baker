import { notFound } from 'next/navigation';
import { getShopRepository } from '@/lib/repo';
import { EnquiryForm } from '@/components/custom/EnquiryForm';

interface CustomCakePageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ product?: string | string[] }>;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Custom cake enquiry route pre-filling flavour/notes when linked from a product card.
 */
export default async function CustomCakePage({ params, searchParams }: CustomCakePageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const repo = getShopRepository();
  const [shop, copy, products] = await Promise.all([
    repo.getShopBySlug(slug),
    repo.getCopy(slug),
    repo.listProducts(slug),
  ]);

  if (!shop || !copy) {
    notFound();
  }

  const productParam = firstParam(query.product);
  const matched = productParam
    ? products.find((p) => p.active && p.id === productParam)
    : undefined;

  const initialFlavour = matched ? matched.name : '';
  const initialNotes = matched
    ? `Interested in ${matched.name}${matched.tagline ? ` — ${matched.tagline}` : ''}`
    : '';

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-accent">
          {shop.name} · {shop.area}
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {copy.customPageTitle}
        </h1>
        <p className="text-sm leading-relaxed text-ink/75 sm:text-base">
          {copy.customPageSubtitle}
        </p>
      </div>

      <EnquiryForm shop={shop} initialFlavour={initialFlavour} initialNotes={initialNotes} />
    </div>
  );
}
