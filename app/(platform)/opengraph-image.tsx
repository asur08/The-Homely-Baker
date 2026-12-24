import { ImageResponse } from 'next/og';
import { BRAND_NAME, sampleOrderLink } from '@/lib/brand';

// The picture shown when the main site is shared: the promise in one line, in the brand colours.
export const alt = `${BRAND_NAME}: one order link for home bakers`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function PlatformPreviewImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#FFF8EF',
          color: '#3B2218',
          padding: '72px 80px',
          borderBottom: '28px solid #B5462E',
        }}
      >
        <div style={{ fontSize: 40, fontWeight: 700 }}>{BRAND_NAME}</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 88, fontWeight: 700, lineHeight: 1.05 }}>One order link for home bakers</div>
          <div style={{ fontSize: 36, marginTop: 24, opacity: 0.8 }}>
            Customers pick the date and the cake. You get every order on one board.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 24, fontSize: 30, opacity: 0.75 }}>
          <span>Free to start</span>
          <span>·</span>
          <span>0% commission</span>
          <span>·</span>
          <span>{sampleOrderLink()}</span>
        </div>
      </div>
    ),
    size,
  );
}
