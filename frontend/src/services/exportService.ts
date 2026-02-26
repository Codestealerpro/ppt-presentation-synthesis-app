// PPTX Export Service using PptxGenJS loaded via CDN
// Exact widescreen 16:9 dimensions: 33.867cm × 19.05cm = 13.333in × 7.5in

import { Slide, SlideTemplate } from '../types/slide';

declare global {
  interface Window {
    PptxGenJS: new () => PptxGenJSInstance;
  }
}

interface PptxGenJSInstance {
  layout: string;
  author: string;
  title: string;
  defineLayout: (opts: { name: string; width: number; height: number }) => void;
  addSlide: () => PptxSlide;
  writeFile: (opts: { fileName: string }) => Promise<void>;
  ShapeType: { rect: string };
}

interface PptxSlide {
  background: { color: string };
  addShape: (type: string, opts: Record<string, unknown>) => void;
  addText: (text: string | unknown[], opts: Record<string, unknown>) => void;
  addImage: (opts: Record<string, unknown>) => void;
  addNotes: (notes: string) => void;
}

let pptxLoaded = false;

async function loadPptxGenJS(): Promise<void> {
  if (pptxLoaded || window.PptxGenJS) {
    pptxLoaded = true;
    return;
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js';
    script.onload = () => {
      pptxLoaded = true;
      resolve();
    };
    script.onerror = () => reject(new Error('Failed to load PptxGenJS'));
    document.head.appendChild(script);
  });
}

function hex(color: string): string {
  return color.replace('#', '').toUpperCase();
}

function getAlign(template: SlideTemplate): 'left' | 'center' | 'right' {
  return (template.titleAlign as 'left' | 'center' | 'right') || 'left';
}

/**
 * Fetch an image URL and convert it to a base64 data URL for embedding in PPTX.
 * PptxGenJS requires either a local path or a data URL for reliable image embedding.
 * Direct remote URLs (e.g., Unsplash CDN) may fail due to CORS or network issues.
 */
async function imageUrlToDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) return null;
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

// Exact dimensions: 33.867cm / 2.54 = 13.333in, 19.05cm / 2.54 = 7.5in
const W = 33.867 / 2.54; // 13.333in
const H = 19.05 / 2.54;  // 7.5in

/**
 * Map a CSS font-weight number to a PptxGenJS bold flag.
 * PptxGenJS uses bold: true/false; we treat weight >= 600 as bold.
 */
function isBold(weight?: number): boolean {
  return (weight ?? 700) >= 600;
}

/**
 * Map CSS textTransform to a PptxGenJS-compatible string transformation.
 * PptxGenJS doesn't support textTransform natively, so we transform the string.
 */
function applyTextTransform(text: string, transform?: string): string {
  if (transform === 'uppercase') return text.toUpperCase();
  if (transform === 'lowercase') return text.toLowerCase();
  if (transform === 'capitalize') return text.replace(/\b\w/g, (c) => c.toUpperCase());
  return text;
}

/**
 * Build a two-part text run array for a bullet item with a chevron marker (›).
 * The chevron is colored in the accent color; the text is colored in the body color.
 * This matches the preview rendering in SlideRenderer.tsx exactly.
 */
function buildChevronBulletRuns(
  text: string,
  accentColor: string,
  bodyColor: string,
  bodyFont: string,
  fontSize: number,
  bodyBold: boolean,
  paraSpaceAfter?: number
): unknown[] {
  return [
    {
      text: '›  ',
      options: {
        fontSize,
        bold: true,
        color: accentColor,
        fontFace: bodyFont,
        ...(paraSpaceAfter !== undefined ? { paraSpaceAfter } : {}),
      },
    },
    {
      text,
      options: {
        fontSize,
        bold: bodyBold,
        color: bodyColor,
        fontFace: bodyFont,
        ...(paraSpaceAfter !== undefined ? { paraSpaceAfter } : {}),
      },
    },
  ];
}

/**
 * Build bullet items for a list of strings using the chevron (›) marker.
 * Each item becomes two text runs: the colored chevron + the body text.
 * PptxGenJS addText accepts a flat array of { text, options } objects;
 * each pair of runs shares the same paragraph via breakLine: false on the first run.
 */
function buildChevronBulletItems(
  lines: string[],
  accentColor: string,
  bodyColor: string,
  bodyFont: string,
  fontSize: number,
  bodyBold: boolean,
  paraSpaceAfter = 8
): unknown[] {
  const items: unknown[] = [];
  lines.forEach((line, idx) => {
    // Chevron marker — starts a new paragraph (default), no line break after
    items.push({
      text: '›  ',
      options: {
        fontSize,
        bold: true,
        color: accentColor,
        fontFace: bodyFont,
        breakLine: false,
        ...(idx > 0 ? { paraSpaceBefore: 4 } : {}),
      },
    });
    // Body text — continues same paragraph, then breaks to next line
    items.push({
      text: line,
      options: {
        fontSize,
        bold: bodyBold,
        color: bodyColor,
        fontFace: bodyFont,
        breakLine: true,
        paraSpaceAfter,
      },
    });
  });
  return items;
}

export async function exportToPptx(
  slides: Slide[],
  template: SlideTemplate,
  filename: string
): Promise<void> {
  await loadPptxGenJS();

  const PptxGenJS = window.PptxGenJS;
  const pres = new PptxGenJS();

  // Set exact widescreen 16:9 dimensions
  pres.defineLayout({ name: 'WIDESCREEN_16_9', width: W, height: H });
  pres.layout = 'WIDESCREEN_16_9';
  pres.author = 'SlideForge AI';
  pres.title = filename || 'Presentation';

  const fonts = template.fonts;
  // Use the template font names directly — these match the Google Fonts names
  const titleFont = fonts?.title || template.fontTitle || 'Calibri';
  const bodyFont = fonts?.body || template.fontBody || 'Calibri';
  const titleBold = isBold(fonts?.titleWeight);
  const bodyBold = isBold(fonts?.bodyWeight);
  const titleItalic = fonts?.titleStyle === 'italic';

  const bgColor = hex(template.colors?.background || template.primaryColor || '#1e3a5f');
  const titleColor = hex(template.colors?.title || '#ffffff');
  const bodyColor = hex(template.colors?.body || '#cccccc');
  const accentColor = hex(template.colors?.accent || template.accentColor || '#c8a951');
  const slideBg = hex(template.colors?.slide || template.backgroundColor || '#ffffff');
  const slideTitleColor = hex(template.colors?.slideTitle || template.primaryColor || '#1e3a5f');
  const slideBodyColor = hex(template.colors?.slideBody || template.textColor || '#333333');
  const titleAlign = getAlign(template);
  const titleTransform = fonts?.titleTextTransform;

  // Pre-fetch all images as data URLs for reliable embedding
  const imageDataUrls: Map<string, string | null> = new Map();
  const imageUrls = slides
    .filter((s) => s.imageUrl && s.imageUrl.trim().length > 0)
    .map((s) => s.imageUrl!);

  // Fetch images in parallel (with concurrency limit)
  const CONCURRENCY = 4;
  for (let i = 0; i < imageUrls.length; i += CONCURRENCY) {
    const batch = imageUrls.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      batch.map(async (url) => {
        if (imageDataUrls.has(url)) return;
        const dataUrl = await imageUrlToDataUrl(url);
        imageDataUrls.set(url, dataUrl);
      })
    );
    void results;
  }

  for (const slide of slides) {
    const pptSlide = pres.addSlide();
    const rawImageUrl = slide.imageUrl && slide.imageUrl.trim().length > 0 ? slide.imageUrl : null;
    const imageData = rawImageUrl ? imageDataUrls.get(rawImageUrl) ?? null : null;
    const hasImage = !!imageData;

    if (slide.layout === 'title') {
      // ── Title slide ──────────────────────────────────────────────────────
      pptSlide.background = { color: bgColor };

      // Background image (full bleed)
      if (hasImage) {
        try {
          pptSlide.addImage({
            data: imageData!,
            x: 0, y: 0, w: W, h: H,
            sizing: { type: 'cover', w: W, h: H },
          });
          // Dark overlay for readability
          pptSlide.addShape(pres.ShapeType.rect, {
            x: 0, y: 0, w: W, h: H,
            fill: { color: '000000', transparency: 45 },
            line: { color: '000000', transparency: 100 },
          });
        } catch {
          // Image failed, continue without it
        }
      }

      // Accent element
      if (titleAlign === 'center') {
        pptSlide.addShape(pres.ShapeType.rect, {
          x: W * 0.35, y: H * 0.08, w: W * 0.3, h: 0.04,
          fill: { color: accentColor },
          line: { color: accentColor },
        });
      } else {
        pptSlide.addShape(pres.ShapeType.rect, {
          x: 0, y: H * 0.25, w: 0.06, h: H * 0.5,
          fill: { color: accentColor },
          line: { color: accentColor },
        });
      }

      // Title — apply text transform for templates that use uppercase etc.
      const titleText = applyTextTransform(slide.title, titleTransform);
      pptSlide.addText(titleText, {
        x: 0.5, y: H * 0.25,
        w: W - 1, h: H * 0.3,
        fontSize: 44,
        bold: titleBold,
        italic: titleItalic,
        color: titleColor,
        fontFace: titleFont,
        align: titleAlign,
        valign: 'middle',
      });

      // Subtitle
      if (slide.content && slide.content.length > 0) {
        pptSlide.addText(slide.content[0], {
          x: 0.5, y: H * 0.58,
          w: W - 1, h: H * 0.2,
          fontSize: 22,
          bold: bodyBold,
          color: bodyColor,
          fontFace: bodyFont,
          align: titleAlign,
          valign: 'top',
        });
      }

      // Bottom accent bar
      pptSlide.addShape(pres.ShapeType.rect, {
        x: 0, y: H - 0.06, w: W, h: 0.06,
        fill: { color: accentColor },
        line: { color: accentColor },
      });
    } else {
      // ── Content slides ────────────────────────────────────────────────────
      pptSlide.background = { color: slideBg };

      // Header bar
      pptSlide.addShape(pres.ShapeType.rect, {
        x: 0, y: 0, w: W, h: H * 0.14,
        fill: { color: bgColor },
        line: { color: bgColor },
      });

      // Accent line under header
      pptSlide.addShape(pres.ShapeType.rect, {
        x: 0, y: H * 0.14, w: W, h: 0.04,
        fill: { color: accentColor },
        line: { color: accentColor },
      });

      // Slide title — apply text transform
      const slideTitleText = applyTextTransform(slide.title, titleTransform);
      pptSlide.addText(slideTitleText, {
        x: 0.4, y: 0.05,
        w: W - 0.8, h: H * 0.12,
        fontSize: 28,
        bold: titleBold,
        italic: titleItalic,
        color: titleColor,
        fontFace: titleFont,
        align: titleAlign,
        valign: 'middle',
      });

      const contentY = H * 0.18;
      const contentH = H * 0.72;
      let contentW = W - 0.8;

      // Image (right side) — only if slide has a valid data URL
      if (hasImage) {
        const imgW = W * 0.38;
        const imgX = W - imgW - 0.3;
        contentW = W * 0.55;
        try {
          pptSlide.addImage({
            data: imageData!,
            x: imgX, y: contentY,
            w: imgW, h: contentH * 0.85,
            sizing: { type: 'contain', w: imgW, h: contentH * 0.85 },
          });
        } catch {
          // Image failed, use full width for content
          contentW = W - 0.8;
        }
      }

      // Content body
      const content = slide.content || [];

      if (slide.layout === 'quote') {
        const quoteText = slide.quote || content[0] || '';
        pptSlide.addText(`"${quoteText}"`, {
          x: 0.6, y: contentY + 0.3,
          w: contentW - 0.4, h: contentH * 0.6,
          fontSize: 24,
          italic: true,
          color: slideTitleColor,
          fontFace: titleFont,
          align: 'center',
          valign: 'middle',
        });
        if (slide.author) {
          pptSlide.addText(`— ${slide.author}`, {
            x: 0.6, y: contentY + contentH * 0.65,
            w: contentW - 0.4, h: 0.4,
            fontSize: 16,
            color: slideBodyColor,
            fontFace: bodyFont,
            align: 'center',
          });
        }
      } else if (slide.layout === 'numbered-steps') {
        const steps = slide.steps || content;
        steps.forEach((step, idx) => {
          const stepH = contentH / Math.max(steps.length, 1);
          pptSlide.addText(`${idx + 1}. ${step}`, {
            x: 0.4, y: contentY + idx * stepH,
            w: contentW, h: stepH - 0.05,
            fontSize: 17,
            color: slideBodyColor,
            fontFace: bodyFont,
            bold: bodyBold,
          });
        });
      } else if (slide.layout === 'pros-cons') {
        const halfW = (contentW - 0.3) / 2;
        pptSlide.addText('Pros', {
          x: 0.4, y: contentY, w: halfW, h: 0.35,
          fontSize: 18, bold: true, color: '22c55e', fontFace: titleFont,
        });
        pptSlide.addText('Cons', {
          x: 0.4 + halfW + 0.3, y: contentY, w: halfW, h: 0.35,
          fontSize: 18, bold: true, color: 'ef4444', fontFace: titleFont,
        });
        // Pros: use + marker in green
        if (slide.pros && slide.pros.length > 0) {
          const prosItems: unknown[] = [];
          slide.pros.forEach((p, idx) => {
            prosItems.push({
              text: '+  ',
              options: {
                fontSize: 16,
                bold: true,
                color: '22c55e',
                fontFace: bodyFont,
                breakLine: false,
                ...(idx > 0 ? { paraSpaceBefore: 4 } : {}),
              },
            });
            prosItems.push({
              text: p,
              options: {
                fontSize: 16,
                bold: bodyBold,
                color: slideBodyColor,
                fontFace: bodyFont,
                breakLine: true,
                paraSpaceAfter: 6,
              },
            });
          });
          pptSlide.addText(prosItems, {
            x: 0.4, y: contentY + 0.4, w: halfW, h: contentH - 0.4, valign: 'top',
          });
        }
        // Cons: use − marker in red
        if (slide.cons && slide.cons.length > 0) {
          const consItems: unknown[] = [];
          slide.cons.forEach((c, idx) => {
            consItems.push({
              text: '\u2212  ',
              options: {
                fontSize: 16,
                bold: true,
                color: 'ef4444',
                fontFace: bodyFont,
                breakLine: false,
                ...(idx > 0 ? { paraSpaceBefore: 4 } : {}),
              },
            });
            consItems.push({
              text: c,
              options: {
                fontSize: 16,
                bold: bodyBold,
                color: slideBodyColor,
                fontFace: bodyFont,
                breakLine: true,
                paraSpaceAfter: 6,
              },
            });
          });
          pptSlide.addText(consItems, {
            x: 0.4 + halfW + 0.3, y: contentY + 0.4, w: halfW, h: contentH - 0.4, valign: 'top',
          });
        }
      } else if (slide.layout === 'quote-stat') {
        const statText = applyTextTransform(slide.stat || '', titleTransform);
        pptSlide.addText(statText, {
          x: 0.4, y: contentY + 0.3, w: contentW, h: H * 0.25,
          fontSize: 54, bold: titleBold, color: accentColor, fontFace: titleFont, align: 'center',
        });
        pptSlide.addText(slide.statLabel || '', {
          x: 0.4, y: contentY + H * 0.3, w: contentW, h: 0.4,
          fontSize: 20, color: slideBodyColor, fontFace: bodyFont, align: 'center',
        });
      } else if (slide.layout === 'two-column') {
        const half = Math.ceil(content.length / 2);
        const left = slide.leftColumn || content.slice(0, half);
        const right = slide.rightColumn || content.slice(half);
        const colW = (contentW - 0.3) / 2;

        // Left column with › chevron markers
        if (left.length > 0) {
          const leftItems = buildChevronBulletItems(
            left, accentColor, slideBodyColor, bodyFont, 16, bodyBold, 6
          );
          pptSlide.addText(leftItems, { x: 0.4, y: contentY, w: colW, h: contentH, valign: 'top' });
        }
        // Right column with › chevron markers
        if (right.length > 0) {
          const rightItems = buildChevronBulletItems(
            right, accentColor, slideBodyColor, bodyFont, 16, bodyBold, 6
          );
          pptSlide.addText(rightItems, { x: 0.4 + colW + 0.3, y: contentY, w: colW, h: contentH, valign: 'top' });
        }
      } else if (slide.layout === 'key-takeaways') {
        // key-takeaways: use ★ marker in accent color
        const takeaways = slide.takeaways || content;
        if (takeaways.length > 0) {
          const takeawayItems: unknown[] = [];
          takeaways.forEach((item, idx) => {
            takeawayItems.push({
              text: '\u2605  ',
              options: {
                fontSize: 18,
                bold: true,
                color: accentColor,
                fontFace: bodyFont,
                breakLine: false,
                ...(idx > 0 ? { paraSpaceBefore: 4 } : {}),
              },
            });
            takeawayItems.push({
              text: item,
              options: {
                fontSize: 18,
                bold: bodyBold,
                color: slideBodyColor,
                fontFace: bodyFont,
                breakLine: true,
                paraSpaceAfter: 8,
              },
            });
          });
          pptSlide.addText(takeawayItems, {
            x: 0.4, y: contentY,
            w: contentW, h: contentH,
            valign: 'top',
          });
        }
      } else {
        // Default: bullets with › chevron markers (covers 'bullets', 'content', 'image', etc.)
        if (content.length > 0) {
          const bulletItems = buildChevronBulletItems(
            content, accentColor, slideBodyColor, bodyFont, 18, bodyBold, 8
          );
          pptSlide.addText(bulletItems, {
            x: 0.4, y: contentY,
            w: contentW, h: contentH,
            valign: 'top',
          });
        }
      }
    }

    // Speaker notes
    if (slide.speakerNotes) {
      pptSlide.addNotes(slide.speakerNotes);
    }
  }

  await pres.writeFile({ fileName: `${filename}.pptx` });
}
