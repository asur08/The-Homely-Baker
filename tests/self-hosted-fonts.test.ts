// Every font is served from the site itself: no Google Fonts links, no build-time download from Google.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { THEME_FONTS } from '@/lib/themes';

const FONTS_DIR = path.join('app', 'fonts');
const FONTS_CSS = path.join(FONTS_DIR, 'fonts.css');

function files(dir: string, pattern: RegExp): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return files(full, pattern);
    return pattern.test(name) ? [full] : [];
  });
}

describe('self-hosted fonts', () => {
  it('has no Google Fonts loader or Google font address anywhere in the site code', () => {
    const code = [
      ...files('app', /\.(ts|tsx|css)$/),
      ...files('components', /\.(ts|tsx|css)$/),
      ...files('lib', /\.(ts|tsx|css)$/),
      ...files('public', /\.(html|css|js|json|svg)$/),
      'middleware.ts',
      'next.config.ts',
    ];
    const offenders = code.filter((file) =>
      /next\/font\/google|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(readFileSync(file, 'utf8')),
    );
    expect(offenders).toEqual([]);
  });

  it('points every @font-face at a font file that ships with the site', () => {
    const css = readFileSync(FONTS_CSS, 'utf8');
    const urls = [...css.matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThan(100);
    const missing = urls.filter((url) => !url.startsWith('./files/') || !existsSync(path.join(FONTS_DIR, url)));
    expect(missing).toEqual([]);
  });

  it('defines every font variable the shop designs and landing page use', () => {
    const css = readFileSync(FONTS_CSS, 'utf8');
    const names = [
      ...Object.values(THEME_FONTS).map((v) => v.replace(/^var\((--[\w-]+)\)$/, '$1')),
      '--font-landing-display',
      '--font-landing-sans',
      '--font-landing-hand',
    ];
    const undefinedNames = names.filter((name) => !new RegExp(`${name}:\\s*"`).test(css));
    expect(undefinedNames).toEqual([]);
  });

  it('keeps the open font licence beside each family', () => {
    const families = readdirSync(path.join(FONTS_DIR, 'files'));
    expect(families.length).toBeGreaterThanOrEqual(20);
    const unlicensed = families.filter((dir) => {
      const licence = path.join(FONTS_DIR, 'files', dir, 'OFL.txt');
      return !existsSync(licence) || !readFileSync(licence, 'utf8').includes('SIL OPEN FONT LICENSE');
    });
    expect(unlicensed).toEqual([]);
  });
});
