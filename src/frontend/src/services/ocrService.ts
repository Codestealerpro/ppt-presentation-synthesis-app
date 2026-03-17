// OCR.space API service for extracting text from PDF page images
// Optimised for handwritten notes: Engine 5 (handwriting) with canvas preprocessing

export interface PageImage {
  pageNum: number;
  dataUrl: string;
}

export interface OcrPageResult {
  pageNum: number;
  text: string;
}

const OCR_SPACE_API_URL = "https://api.ocr.space/parse/image";
// Free-tier demo key — users can override via localStorage key 'ocr_space_api_key'
const DEFAULT_OCR_API_KEY = "helloworld";

function getOcrApiKey(): string {
  return localStorage.getItem("ocr_space_api_key") || DEFAULT_OCR_API_KEY;
}

/**
 * Preprocess a base64 image data URL to improve OCR accuracy on handwritten text.
 * Steps: grayscale → contrast boost → adaptive thresholding → sharpen.
 * Returns a new base64 PNG data URL.
 */
export async function preprocessImageForOcr(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d")!;

      // Draw original
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      // --- Step 1: Grayscale ---
      for (let i = 0; i < data.length; i += 4) {
        const gray =
          0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        data[i] = data[i + 1] = data[i + 2] = gray;
      }

      // --- Step 2: Contrast enhancement (stretch histogram) ---
      let min = 255;
      let max = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] < min) min = data[i];
        if (data[i] > max) max = data[i];
      }
      const range = max - min || 1;
      for (let i = 0; i < data.length; i += 4) {
        const stretched = ((data[i] - min) / range) * 255;
        data[i] = data[i + 1] = data[i + 2] = stretched;
      }

      // --- Step 3: Adaptive thresholding (local mean, block 15x15) ---
      const w = canvas.width;
      const h = canvas.height;
      const block = 15;
      const half = Math.floor(block / 2);
      const gray2d: number[][] = [];
      for (let y = 0; y < h; y++) {
        gray2d[y] = [];
        for (let x = 0; x < w; x++) {
          gray2d[y][x] = data[(y * w + x) * 4];
        }
      }
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let sum = 0;
          let count = 0;
          for (let dy = -half; dy <= half; dy++) {
            for (let dx = -half; dx <= half; dx++) {
              const ny = y + dy;
              const nx = x + dx;
              if (ny >= 0 && ny < h && nx >= 0 && nx < w) {
                sum += gray2d[ny][nx];
                count++;
              }
            }
          }
          const mean = sum / count;
          const idx = (y * w + x) * 4;
          const val = gray2d[y][x] < mean - 8 ? 0 : 255;
          data[idx] = data[idx + 1] = data[idx + 2] = val;
        }
      }

      // --- Step 4: Sharpening (unsharp mask via simple kernel) ---
      const sharpenKernel = [0, -1, 0, -1, 5, -1, 0, -1, 0];
      const src = new Uint8ClampedArray(data);
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          let val = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              const px = ((y + ky) * w + (x + kx)) * 4;
              val += src[px] * sharpenKernel[(ky + 1) * 3 + (kx + 1)];
            }
          }
          const idx = (y * w + x) * 4;
          const clamped = Math.max(0, Math.min(255, val));
          data[idx] = data[idx + 1] = data[idx + 2] = clamped;
          data[idx + 3] = 255;
        }
      }

      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(dataUrl); // fallback: use original
    img.src = dataUrl;
  });
}

/**
 * Call OCR.space with a specific engine number.
 * Returns extracted text or empty string on failure.
 */
async function callOcrSpaceEngine(
  dataUrl: string,
  engine: "2" | "5",
): Promise<string> {
  const apiKey = getOcrApiKey();

  const formData = new FormData();
  formData.append("base64Image", dataUrl);
  formData.append("apikey", apiKey);
  formData.append("language", "eng");
  formData.append("isOverlayRequired", "false");
  formData.append("detectOrientation", "true");
  formData.append("scale", "true");
  formData.append("isTable", "false");
  formData.append("OCREngine", engine);
  // Engine 5 is specifically trained for handwritten text
  // Engine 2 is the general high-accuracy engine (fallback)

  const response = await fetch(OCR_SPACE_API_URL, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`OCR.space HTTP ${response.status}`);
  }

  const data = await response.json();

  if (data.IsErroredOnProcessing) {
    const errMsg = Array.isArray(data.ErrorMessage)
      ? data.ErrorMessage.join("; ")
      : String(data.ErrorMessage || "Unknown OCR error");
    throw new Error(`OCR.space error: ${errMsg}`);
  }

  const parsedResults: Array<{ ParsedText?: string }> =
    data.ParsedResults || [];
  return parsedResults
    .map((r) => r.ParsedText || "")
    .join("\n")
    .trim();
}

/**
 * Send a single base64 image data URL to OCR.space and return extracted text.
 * Strategy:
 *   1. Preprocess image (grayscale, contrast, threshold, sharpen)
 *   2. Try Engine 5 (handwriting-optimised)
 *   3. If result too short (<20 chars), retry with Engine 2 (general)
 *   4. Return whichever result has more content
 */
export async function recognizeText(dataUrl: string): Promise<string> {
  // Preprocess for better handwriting recognition
  let processedUrl: string;
  try {
    processedUrl = await preprocessImageForOcr(dataUrl);
  } catch {
    processedUrl = dataUrl;
  }

  let engine5Text = "";
  let engine2Text = "";

  // Try Engine 5 first (handwriting)
  try {
    engine5Text = await callOcrSpaceEngine(processedUrl, "5");
  } catch (err) {
    console.warn("OCR Engine 5 failed, will try Engine 2:", err);
  }

  // If Engine 5 returned very little, also try Engine 2 on preprocessed image
  if (engine5Text.length < 20) {
    try {
      engine2Text = await callOcrSpaceEngine(processedUrl, "2");
    } catch (err) {
      console.warn("OCR Engine 2 also failed:", err);
    }
  }

  // Return whichever engine produced more content
  const best =
    engine5Text.length >= engine2Text.length ? engine5Text : engine2Text;

  // If preprocessed image gave nothing at all, retry both engines on original image
  if (best.length < 10 && processedUrl !== dataUrl) {
    let orig5 = "";
    let orig2 = "";
    try {
      orig5 = await callOcrSpaceEngine(dataUrl, "5");
    } catch {
      /* ignore */
    }
    if (orig5.length < 20) {
      try {
        orig2 = await callOcrSpaceEngine(dataUrl, "2");
      } catch {
        /* ignore */
      }
    }
    const origBest = orig5.length >= orig2.length ? orig5 : orig2;
    return origBest.length > best.length ? origBest : best;
  }

  return best;
}

/**
 * Run OCR on multiple page images sequentially and return results grouped by page.
 * Adds a small delay between requests to respect free-tier rate limits.
 */
export async function extractTextFromImages(
  images: PageImage[],
): Promise<OcrPageResult[]> {
  const results: OcrPageResult[] = [];

  for (let i = 0; i < images.length; i++) {
    const image = images[i];
    try {
      const text = await recognizeText(image.dataUrl);
      results.push({ pageNum: image.pageNum, text });
    } catch (err) {
      console.warn(`OCR failed for page ${image.pageNum}:`, err);
      results.push({ pageNum: image.pageNum, text: "" });
    }

    // Delay between pages to avoid rate limiting on free tier
    if (i < images.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 800));
    }
  }

  return results;
}
