import { NextResponse } from 'next/server';
import { isLiveMode } from '@/lib/repo';
import { PREVIEW_THEME_COOKIE, previewTheme } from '@/lib/theme-preview';

const DEMO_SHOP = '/s/eroor-demo';

/** Opens the demo shop in the chosen design (demo mode only); /themes/try/off ends the preview. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const theme = previewTheme(id, { live: isLiveMode() });
  const response = NextResponse.redirect(new URL(theme ? DEMO_SHOP : '/themes', request.url));
  if (theme) {
    response.cookies.set(PREVIEW_THEME_COOKIE, theme, { path: '/', maxAge: 60 * 60 * 24, sameSite: 'lax' });
  } else {
    response.cookies.delete(PREVIEW_THEME_COOKIE);
  }
  return response;
}
