import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import type { Slide, SlideTemplate } from "../types/slide";
import SlideRenderer from "./SlideRenderer";

interface SlidePreviewProps {
  slides: Slide[];
  template: SlideTemplate;
  currentIndex: number;
  onIndexChange: (index: number) => void;
}

// Exact 16:9 ratio from 33.867 × 19.05 cm
const ASPECT_RATIO = 33.867 / 19.05; // ≈ 1.7778

const SlidePreview: React.FC<SlidePreviewProps> = ({
  slides,
  template,
  currentIndex,
  onIndexChange,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const goNext = useCallback(() => {
    if (currentIndex < slides.length - 1) onIndexChange(currentIndex + 1);
  }, [currentIndex, slides.length, onIndexChange]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) onIndexChange(currentIndex - 1);
  }, [currentIndex, onIndexChange]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") goNext();
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") goPrev();
      if (e.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [goNext, goPrev]);

  if (!slides.length) return null;

  const currentSlide = slides[currentIndex];

  const SlideCanvas = ({ className = "" }: { className?: string }) => (
    <div
      className={`relative w-full overflow-hidden rounded-lg shadow-2xl ${className}`}
      style={{ aspectRatio: `${ASPECT_RATIO}` }}
    >
      <SlideRenderer slide={currentSlide} template={template} />
    </div>
  );

  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95">
        <button
          type="button"
          onClick={() => setIsFullscreen(false)}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
        >
          <X size={20} />
        </button>
        <div className="w-full max-w-6xl px-8">
          <SlideCanvas />
        </div>
        <div className="flex items-center gap-6 mt-6">
          <button
            type="button"
            onClick={goPrev}
            disabled={currentIndex === 0}
            className="p-3 rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-30 transition-colors"
          >
            <ChevronLeft size={24} />
          </button>
          <span className="text-white/70 text-sm font-medium">
            {currentIndex + 1} / {slides.length}
          </span>
          <button
            type="button"
            onClick={goNext}
            disabled={currentIndex === slides.length - 1}
            className="p-3 rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-30 transition-colors"
          >
            <ChevronRight size={24} />
          </button>
        </div>
        {/* Thumbnail strip */}
        <div className="flex gap-2 mt-4 overflow-x-auto max-w-4xl px-4 pb-2">
          {slides.map((slide, idx) => (
            <button
              type="button"
              key={slide.id}
              onClick={() => onIndexChange(idx)}
              className="flex-shrink-0 transition-all"
              style={{
                outline:
                  idx === currentIndex
                    ? "2px solid white"
                    : "2px solid transparent",
                borderRadius: 4,
              }}
            >
              <div
                className="overflow-hidden rounded"
                style={{ width: 96, aspectRatio: `${ASPECT_RATIO}` }}
              >
                <SlideRenderer slide={slide} template={template} scale={0.18} />
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Main preview */}
      <div className="relative">
        <SlideCanvas />
        {/* Controls overlay */}
        <div className="absolute bottom-3 right-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="p-1.5 rounded-md bg-black/40 hover:bg-black/60 text-white transition-colors"
            title="Fullscreen"
          >
            <Maximize2 size={14} />
          </button>
        </div>
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-3">
          <button
            type="button"
            onClick={goPrev}
            disabled={currentIndex === 0}
            className="p-1.5 rounded-full bg-black/40 hover:bg-black/60 text-white disabled:opacity-30 transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-white/80 text-xs font-medium bg-black/40 px-2 py-0.5 rounded-full">
            {currentIndex + 1} / {slides.length}
          </span>
          <button
            type="button"
            onClick={goNext}
            disabled={currentIndex === slides.length - 1}
            className="p-1.5 rounded-full bg-black/40 hover:bg-black/60 text-white disabled:opacity-30 transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Thumbnail strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {slides.map((slide, idx) => (
          <button
            type="button"
            key={slide.id}
            onClick={() => onIndexChange(idx)}
            className="flex-shrink-0 transition-all hover:scale-105"
            style={{
              outline:
                idx === currentIndex
                  ? "2px solid var(--color-accent)"
                  : "2px solid transparent",
              borderRadius: 4,
            }}
          >
            <div
              className="overflow-hidden rounded"
              style={{ width: 80, aspectRatio: `${ASPECT_RATIO}` }}
            >
              <SlideRenderer slide={slide} template={template} scale={0.15} />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default SlidePreview;
