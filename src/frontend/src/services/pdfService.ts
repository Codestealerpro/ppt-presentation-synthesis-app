// PDF.js service for text extraction, page rendering, and diagram detection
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

/** A single PDF page with its extracted text and optional cropped diagram image. */
export interface ExtractedPageWithDiagram {
  pageNum: number;
  text: string;
  diagramImage?: string; // base64 PNG data URL of cropped diagram region
}

let pdfJsLoadPromise: Promise<void> | null = null;

function ensurePdfJs(): Promise<void> {
  if (pdfJsLoadPromise) return pdfJsLoadPromise;

  pdfJsLoadPromise = new Promise((resolve, reject) => {
    if ((window as any).pdfjsLib) {
      resolve();
      return;
    }

    const script = document.createElement("script");
    script.src =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js";
    script.onload = () => {
      const pdfjsLib = (window as any).pdfjsLib;
      if (!pdfjsLib) {
        reject(new Error("PDF.js failed to load"));
        return;
      }
      pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js";
      resolve();
    };
    script.onerror = () => {
      pdfJsLoadPromise = null;
      reject(new Error("Failed to load PDF.js from CDN"));
    };
    document.head.appendChild(script);
  });

  return pdfJsLoadPromise;
}

/**
 * Render each page of a PDF to a canvas at high resolution (scale 3.0)
 * to maximise OCR accuracy on handwritten and scanned content.
 */
export async function renderPdfPagesToImages(
  file: File,
  scale = 3.0,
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

    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;

    pages.push({
      pageNum: i,
      dataUrl: canvas.toDataURL("image/png"),
      width: viewport.width,
      height: viewport.height,
    });
  }

  return pages;
}

/**
 * Extract structured text with positional and font-size metadata from a PDF.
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
      const str: string = item.str ?? "";
      if (!str.trim()) continue;

      const transform: number[] = item.transform ?? [1, 0, 0, 12, 0, 0];
      const scaleX = Math.abs(transform[0]);
      const scaleY = Math.abs(transform[3]);
      const fontSize =
        Math.max(scaleX, scaleY) > 1 ? Math.max(scaleX, scaleY) : 12;

      const x = transform[4] ?? 0;
      const y = viewport.height - (transform[5] ?? 0);

      items.push({
        text: str,
        x,
        y,
        fontSize,
        fontName: item.fontName ?? "",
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
    (sum, page) =>
      sum + page.items.reduce((s, item) => s + item.text.length, 0),
    0,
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
        .join(" "),
    )
    .join("\n\n")
    .trim();
}

/**
 * Detect and crop the diagram region from a rendered PDF page.
 *
 * Strategy:
 * 1. Get text item bounding boxes in canvas coordinate space
 * 2. Scan the canvas in horizontal bands; mark bands that contain text
 * 3. Find the largest contiguous block of bands WITHOUT text
 * 4. If that block is >= 15% of page height AND contains non-white pixels (>= 3%), return the cropped region as a base64 PNG
 * 5. Otherwise return null (no diagram detected)
 */
async function detectAndCropDiagram(
  pdfPage: any,
  scale = 2.5,
): Promise<string | null> {
  try {
    const naturalViewport = pdfPage.getViewport({ scale: 1.0 });
    const viewport = pdfPage.getViewport({ scale });

    // Render page
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await pdfPage.render({ canvasContext: ctx, viewport }).promise;

    // Get text positions
    const textContent = await pdfPage.getTextContent();

    const BAND = 10; // px per band
    const numBands = Math.ceil(canvas.height / BAND);
    const textBands = new Set<number>();

    const _scaleX = canvas.width / naturalViewport.width;
    const scaleY = canvas.height / naturalViewport.height;

    for (const item of textContent.items) {
      if (!item || !("transform" in item)) continue;
      const tx: number[] = item.transform;
      const pdfY = tx[5] as number;
      const itemH = Math.abs(item.height as number) || 10;

      // Convert PDF (bottom-left) → canvas (top-left)
      const canvasTop = canvas.height - (pdfY + itemH) * scaleY;
      const canvasBot = canvas.height - pdfY * scaleY;

      const bandTop = Math.max(0, Math.floor(canvasTop / BAND) - 1);
      const bandBot = Math.min(numBands - 1, Math.ceil(canvasBot / BAND) + 1);
      for (let b = bandTop; b <= bandBot; b++) textBands.add(b);
    }

    // Find largest contiguous text-free region (skip top 5% and bottom 5% margins)
    const marginBands = Math.floor(numBands * 0.05);
    let bestStart = -1;
    let bestLen = 0;
    let curStart = -1;
    let curLen = 0;

    for (let b = marginBands; b < numBands - marginBands; b++) {
      if (!textBands.has(b)) {
        if (curStart === -1) {
          curStart = b;
          curLen = 0;
        }
        curLen++;
        if (curLen > bestLen) {
          bestLen = curLen;
          bestStart = curStart;
        }
      } else {
        curStart = -1;
        curLen = 0;
      }
    }

    // Must cover at least 15% of page height
    const minBands = Math.floor(numBands * 0.15);
    if (bestLen < minBands || bestStart === -1) return null;

    // Region in canvas pixels (with small padding)
    const pad = BAND * 2;
    const regionY = Math.max(0, bestStart * BAND - pad);
    const regionH = Math.min(canvas.height - regionY, bestLen * BAND + pad * 2);

    // Check pixel content — must have >= 3% non-white pixels
    const imageData = ctx.getImageData(0, regionY, canvas.width, regionH);
    const { data } = imageData;
    let nonWhite = 0;
    const total = canvas.width * regionH;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] < 240 || data[i + 1] < 240 || data[i + 2] < 240) nonWhite++;
    }
    if (nonWhite / total < 0.03) return null;

    // Crop the diagram
    const crop = document.createElement("canvas");
    crop.width = canvas.width;
    crop.height = regionH;
    const cropCtx = crop.getContext("2d")!;
    cropCtx.fillStyle = "white";
    cropCtx.fillRect(0, 0, crop.width, crop.height);
    cropCtx.drawImage(
      canvas,
      0,
      regionY,
      canvas.width,
      regionH,
      0,
      0,
      canvas.width,
      regionH,
    );

    return crop.toDataURL("image/png");
  } catch (err) {
    console.warn("Diagram detection failed for page:", err);
    return null;
  }
}

/**
 * Extract text AND detect/crop diagrams from each PDF page.
 * Returns per-page data including optional cropped diagram images.
 * Uses hybrid extraction: PDF.js first, OCR.space fallback for scanned pages.
 */
export async function extractPdfPagesWithDiagrams(
  file: File,
  onProgress?: (label: string) => void,
): Promise<{
  pages: ExtractedPageWithDiagram[];
  combinedText: string;
  method: "pdfjs" | "ocr";
}> {
  await ensurePdfJs();
  const pdfjsLib = (window as any).pdfjsLib;

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const numPages: number = pdf.numPages;

  onProgress?.("Extracting text and detecting diagrams…");

  const pages: ExtractedPageWithDiagram[] = [];
  let totalChars = 0;

  for (let i = 1; i <= numPages; i++) {
    onProgress?.(`Processing page ${i} of ${numPages}…`);

    const pdfPage = await pdf.getPage(i);
    const viewport = pdfPage.getViewport({ scale: 1.0 });

    // Extract text via PDF.js
    let pageText = "";
    try {
      const textContent = await pdfPage.getTextContent();
      const items: TextItem[] = [];
      for (const item of textContent.items) {
        const str: string = item.str ?? "";
        if (!str.trim()) continue;
        const transform: number[] = item.transform ?? [1, 0, 0, 12, 0, 0];
        const scaleX = Math.abs(transform[0]);
        const scaleY = Math.abs(transform[3]);
        const fontSize =
          Math.max(scaleX, scaleY) > 1 ? Math.max(scaleX, scaleY) : 12;
        items.push({
          text: str,
          x: transform[4] ?? 0,
          y: viewport.height - (transform[5] ?? 0),
          fontSize,
          fontName: item.fontName ?? "",
        });
      }
      pageText = items
        .sort((a, b) => a.y - b.y || a.x - b.x)
        .map((it) => it.text)
        .join(" ")
        .trim();
      totalChars += pageText.length;
    } catch {
      // ignore text extraction failure for this page
    }

    // Detect and crop diagram from page
    onProgress?.(`Detecting diagrams on page ${i}…`);
    const diagramImage = await detectAndCropDiagram(pdfPage, 2.5);

    pages.push({
      pageNum: i,
      text: pageText,
      diagramImage: diagramImage ?? undefined,
    });
  }

  // If total text is insufficient, fall back to OCR for all pages
  let method: "pdfjs" | "ocr" = "pdfjs";
  if (totalChars < 50) {
    onProgress?.("Scanned PDF — running OCR.space for text extraction…");
    method = "ocr";

    // Render pages for OCR
    const pageImages: { pageNum: number; dataUrl: string }[] = [];
    for (let i = 1; i <= numPages; i++) {
      onProgress?.(`Rendering page ${i} for OCR…`);
      const pdfPage = await pdf.getPage(i);
      const scaleForOcr = 3.0;
      const viewport = pdfPage.getViewport({ scale: scaleForOcr });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await pdfPage.render({ canvasContext: ctx, viewport }).promise;
      pageImages.push({ pageNum: i, dataUrl: canvas.toDataURL("image/png") });
    }

    const { extractTextFromImages } = await import("./ocrService");
    onProgress?.(`Running OCR on ${numPages} page(s)…`);
    const ocrResults = await extractTextFromImages(pageImages);

    // Merge OCR text back into pages (diagrams already detected above)
    for (let i = 0; i < pages.length; i++) {
      const ocrPage = ocrResults.find((r) => r.pageNum === pages[i].pageNum);
      if (ocrPage) pages[i].text = ocrPage.text;
    }
  }

  const combinedText = pages
    .map((p) => p.text)
    .join("\n\n")
    .trim();

  return { pages, combinedText, method };
}

/**
 * Hybrid PDF text extraction (original, no diagram detection):
 * 1. Try PDF.js text extraction first (fast, accurate for text-based PDFs)
 * 2. If text yield is insufficient (<50 chars), fall back to OCR.space API
 *
 * Returns { text, method } where method is 'pdfjs' or 'ocr'
 */
export async function extractTextHybrid(
  file: File,
  onProgress?: (label: string) => void,
): Promise<{ text: string; method: "pdfjs" | "ocr" }> {
  // Step 1: Try PDF.js extraction
  onProgress?.("Extracting text from PDF…");
  const extractedPages = await extractTextFromPDF(file);
  const charCount = countExtractedChars(extractedPages);

  if (charCount >= 50) {
    const text = extractedPagesToText(extractedPages);
    return { text, method: "pdfjs" };
  }

  // Step 2: Scanned / handwritten PDF — render at 3× scale for best OCR quality
  onProgress?.("Scanned PDF detected — rendering pages at high resolution…");
  const pageImages = await renderPdfPagesToImages(file, 3.0);

  const { extractTextFromImages } = await import("./ocrService");

  onProgress?.(
    `Running handwriting OCR on ${pageImages.length} page(s)… (this may take a moment)`,
  );
  const ocrResults = await extractTextFromImages(
    pageImages.map((p) => ({ pageNum: p.pageNum, dataUrl: p.dataUrl })),
  );

  const text = ocrResults
    .map((r) => r.text)
    .join("\n\n")
    .trim();

  return { text, method: "ocr" };
}
