import { fetchImageForSlide } from "../services/imageService";
import type { Slide } from "../types/slide";

/**
 * All slides get images for topic-based presentations.
 */
function slideNeedsImage(_slide: Slide, _index: number): boolean {
  return true;
}

/**
 * Enhance slides with per-slide relevant images.
 * Each slide's image query is derived exclusively from its own title and content —
 * no global presentation topic is used as a fallback.
 */
export async function enhanceSlides(
  slides: Slide[],
  onProgress?: (current: number, total: number) => void,
): Promise<Slide[]> {
  const eligibleIndices = slides
    .map((slide, i) => ({ slide, i }))
    .filter(({ slide, i }) => slideNeedsImage(slide, i))
    .map(({ i }) => i);

  const enhanced = [...slides];

  for (let idx = 0; idx < eligibleIndices.length; idx++) {
    const slideIndex = eligibleIndices[idx];
    const slide = enhanced[slideIndex];
    try {
      // Pass only slide-specific context: title, content, and imageQuery
      // No global topic — each slide finds its own relevant image
      const imageUrl = await fetchImageForSlide(
        slide.title,
        slide.content,
        slide.imageQuery,
      );
      if (imageUrl) {
        enhanced[slideIndex] = { ...slide, imageUrl };
      }
    } catch (err) {
      console.warn(`Image fetch failed for slide ${slideIndex}:`, err);
    }
    if (onProgress) {
      onProgress(idx + 1, eligibleIndices.length);
    }
  }

  return enhanced;
}

export async function enhanceSlidesWithImages(
  slides: Slide[],
  onProgress?: (current: number, total: number) => void,
): Promise<Slide[]> {
  return enhanceSlides(slides, onProgress);
}

export async function enhanceSlidesSequential(
  slides: Slide[],
  onProgress?: (current: number, total: number) => void,
): Promise<Slide[]> {
  return enhanceSlides(slides, onProgress);
}
