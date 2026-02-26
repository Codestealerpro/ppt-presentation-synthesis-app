// PDF.js service for text extraction and page rendering
// Provides hybrid extraction: PDF.js for text-based PDFs, OCR.space for scanned PDFs

export interface TextItem {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  fontName: string;
}

export interface ExtractedPage {
  pageNum: number;
  items: TextItem[];
  width: number;
  height: number;
}

export interface PageImageData {
  pageNum: number;
  dataUrl: string;
  width: number;
  height: number;
}

let pdfJsLoadPromise: Promise<void> | null = null;

function ensurePdfJs(): Promise<void> {
  if (pdfJsLoadPromise) return pdfJsLoadPromise;

  pdfJsLoadPromise = new Promise((resolve, reject) => {
    // Check if already loaded
    if ((window as any).pdfjsLib) {
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js';
    script.onload = () => {
      const pdfjsLib = (window as any).pdfjsLib;
      if (!pdfjsLib) {
        reject(new Error('PDF.js failed to load'));
        return;
      }
      pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
      resolve();
    };
    script.onerror = () => {
      pdfJsLoadPromise = null; // allow retry
      reject(new Error('Failed to load PDF.js from CDN'));
    };
    document.head.appendChild(script);
  });

  return pdfJsLoadPromise;
}

/**
 * Render each page of a PDF to a canvas and return image data URLs.
 * Used as input for OCR when direct text extraction is insufficient.
 */
export async function renderPdfPagesToImages(
  file: File,
  scale = 2.0
): Promise<PageImageData[]> {
  await ensurePdfJs();
  const pdfjsLib = (window as any).pdfjsLib;

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const pages: PageImageData[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d')!;

    await page.render({ canvasContext: ctx, viewport }).promise;

    pages.push({
      pageNum: i,
      dataUrl: canvas.toDataURL('image/png'),
      width: viewport.width,
      height: viewport.height,
    });
  }

  return pages;
}

/**
 * Extract structured text with positional and font-size metadata from a PDF.
 * Returns an array of ExtractedPage objects, one per page.
 */
export async function extractTextFromPDF(file: File): Promise<ExtractedPage[]> {
  await ensurePdfJs();
  const pdfjsLib = (window as any).pdfjsLib;

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const extractedPages: ExtractedPage[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.0 });

    let textContent: any;
    try {
      textContent = await page.getTextContent();
    } catch {
      extractedPages.push({
        pageNum,
        items: [],
        width: viewport.width,
        height: viewport.height,
      });
      continue;
    }

    const items: TextItem[] = [];

    for (const item of textContent.items) {
      const str: string = item.str ?? '';
      if (!str.trim()) continue;

      const transform: number[] = item.transform ?? [1, 0, 0, 12, 0, 0];
      const scaleX = Math.abs(transform[0]);
      const scaleY = Math.abs(transform[3]);
      const fontSize = Math.max(scaleX, scaleY) > 1 ? Math.max(scaleX, scaleY) : 12;

      const x = transform[4] ?? 0;
      const y = viewport.height - (transform[5] ?? 0);

      items.push({
        text: str,
        x,
        y,
        fontSize,
        fontName: item.fontName ?? '',
      });
    }

    extractedPages.push({
      pageNum,
      items,
      width: viewport.width,
      height: viewport.height,
    });
  }

  return extractedPages;
}

/**
 * Count total characters across all extracted pages.
 */
export function countExtractedChars(pages: ExtractedPage[]): number {
  return pages.reduce(
    (sum, page) => sum + page.items.reduce((s, item) => s + item.text.length, 0),
    0
  );
}

/**
 * Convert ExtractedPage array to a plain text string (one line per text item).
 */
export function extractedPagesToText(pages: ExtractedPage[]): string {
  return pages
    .map((page) =>
      page.items
        .sort((a, b) => a.y - b.y || a.x - b.x)
        .map((item) => item.text)
        .join(' ')
    )
    .join('\n\n')
    .trim();
}

/**
 * Hybrid PDF text extraction:
 * 1. Try PDF.js text extraction first (fast, accurate for text-based PDFs)
 * 2. If text yield is insufficient (<50 chars), fall back to OCR.space API
 *    by rendering pages to images and sending them for OCR
 *
 * Returns { text, method } where method is 'pdfjs' or 'ocr'
 */
export async function extractTextHybrid(
  file: File,
  onProgress?: (label: string) => void
): Promise<{ text: string; method: 'pdfjs' | 'ocr' }> {
  // Step 1: Try PDF.js extraction
  onProgress?.('Extracting text from PDF with PDF.js…');
  const extractedPages = await extractTextFromPDF(file);
  const charCount = countExtractedChars(extractedPages);

  if (charCount >= 50) {
    // Sufficient text — use PDF.js result
    const text = extractedPagesToText(extractedPages);
    return { text, method: 'pdfjs' };
  }

  // Step 2: Insufficient text — fall back to OCR.space
  onProgress?.('Scanned PDF detected — rendering pages for OCR…');
  const pageImages = await renderPdfPagesToImages(file, 2.0);

  // Import OCR service dynamically to avoid circular deps
  const { extractTextFromImages } = await import('./ocrService');

  onProgress?.(`Sending ${pageImages.length} page(s) to OCR.space for extraction…`);
  const ocrResults = await extractTextFromImages(
    pageImages.map((p) => ({ pageNum: p.pageNum, dataUrl: p.dataUrl }))
  );

  const text = ocrResults
    .map((r) => r.text)
    .join('\n\n')
    .trim();

  return { text, method: 'ocr' };
}
