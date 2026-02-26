// OCR.space API service for extracting text from PDF page images
// Replaces Tesseract.js with a more accurate cloud-based OCR solution

export interface PageImage {
  pageNum: number;
  dataUrl: string;
}

export interface OcrPageResult {
  pageNum: number;
  text: string;
}

const OCR_SPACE_API_URL = 'https://api.ocr.space/parse/image';
// Free-tier demo key — users can override via localStorage key 'ocr_space_api_key'
const DEFAULT_OCR_API_KEY = 'helloworld';

function getOcrApiKey(): string {
  return localStorage.getItem('ocr_space_api_key') || DEFAULT_OCR_API_KEY;
}

/**
 * Send a single base64 image data URL to OCR.space and return extracted text.
 * Uses OCR Engine 2 for better accuracy on printed/scanned documents.
 */
export async function recognizeText(dataUrl: string): Promise<string> {
  const apiKey = getOcrApiKey();

  const formData = new FormData();
  formData.append('base64Image', dataUrl);
  formData.append('apikey', apiKey);
  formData.append('language', 'eng');
  formData.append('isOverlayRequired', 'false');
  formData.append('detectOrientation', 'true');
  formData.append('scale', 'true');
  formData.append('OCREngine', '2'); // Engine 2 is more accurate for most documents

  try {
    const response = await fetch(OCR_SPACE_API_URL, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`OCR.space API returned HTTP ${response.status}`);
    }

    const data = await response.json();

    // Check for API-level errors
    if (data.IsErroredOnProcessing) {
      const errMsg = Array.isArray(data.ErrorMessage)
        ? data.ErrorMessage.join('; ')
        : String(data.ErrorMessage || 'Unknown OCR error');
      throw new Error(`OCR.space error: ${errMsg}`);
    }

    // Extract text from all parsed results
    const parsedResults: Array<{ ParsedText?: string }> = data.ParsedResults || [];
    const text = parsedResults
      .map((r) => r.ParsedText || '')
      .join('\n')
      .trim();

    return text;
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('OCR.space')) {
      throw err; // re-throw OCR-specific errors
    }
    console.warn('OCR.space request failed for page:', err);
    return '';
  }
}

/**
 * Run OCR on multiple page images sequentially and return results grouped by page.
 * Adds a small delay between requests to respect free-tier rate limits.
 */
export async function extractTextFromImages(
  images: PageImage[]
): Promise<OcrPageResult[]> {
  const results: OcrPageResult[] = [];

  for (let i = 0; i < images.length; i++) {
    const image = images[i];
    try {
      const text = await recognizeText(image.dataUrl);
      results.push({ pageNum: image.pageNum, text });
    } catch (err) {
      console.warn(`OCR failed for page ${image.pageNum}:`, err);
      results.push({ pageNum: image.pageNum, text: '' });
    }

    // Small delay between pages to avoid rate limiting on free tier
    if (i < images.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }

  return results;
}
