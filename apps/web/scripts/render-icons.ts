import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

/** Draws the PNG icons from `icon.svg`. Only needed when the drawing changes. */
const PUBLIC = new URL('../public/', import.meta.url);

interface IconFile {
  path: string;
  size: number;
  /** Fills the whole square, because the phone cuts the shape itself. */
  isFullBleed: boolean;
  /** Android can cut a maskable icon to a circle, so the drawing needs more room around it. */
  glyphScale: number;
}

const ICONS: IconFile[] = [
  { path: 'icons/icon-192.png', size: 192, isFullBleed: false, glyphScale: 1 },
  { path: 'icons/icon-512.png', size: 512, isFullBleed: false, glyphScale: 1 },
  { path: 'icons/maskable-512.png', size: 512, isFullBleed: true, glyphScale: 0.85 },
  { path: 'icons/apple-touch-icon.png', size: 180, isFullBleed: true, glyphScale: 1 },
];

const svg = await readFile(new URL('icon.svg', PUBLIC), 'utf8');
const browser = await chromium.launch();
for (const { path, size, isFullBleed, glyphScale } of ICONS) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(
    `<style>
      body { margin: 0 }
      svg { display: block }
      #background { rx: ${isFullBleed ? '0' : '112px'} }
      #glyph { transform: scale(${String(glyphScale)}); transform-origin: center }
    </style>${svg}`,
  );
  await page.screenshot({ path: fileURLToPath(new URL(path, PUBLIC)), omitBackground: true });
}
await browser.close();
