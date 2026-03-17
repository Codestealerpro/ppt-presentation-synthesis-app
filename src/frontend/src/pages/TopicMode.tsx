import {
  AlertCircle,
  ChevronLeft,
  Image,
  Key,
  Loader2,
  Sparkles,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import ExportButton from "../components/ExportButton";
import SlidePreview from "../components/SlidePreview";
import TemplateSelector from "../components/TemplateSelector";
import { templates } from "../config/templates";
import { generateSlidesFromTopic, getGroqApiKey } from "../services/aiService";
import type { Slide, SlideTemplate } from "../types/slide";
import { enhanceSlidesWithImages } from "../utils/slideEnhancer";

interface TopicModeProps {
  onBack: () => void;
  onOpenApiKeys?: () => void;
}

type Stage = "idle" | "generating" | "enhancing" | "done" | "error";

const STAGE_LABELS: Record<Stage, string> = {
  idle: "",
  generating: "Generating slides with AI…",
  enhancing: "Fetching per-slide Unsplash images…",
  done: "Done!",
  error: "An error occurred.",
};

const inputClass =
  "w-full border border-white/10 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 text-sm transition-colors";

const darkCard = "bg-[#0d0d1a] border border-white/10 rounded-xl shadow-xl";

const TopicMode: React.FC<TopicModeProps> = ({ onBack, onOpenApiKeys }) => {
  const [topic, setTopic] = useState("");
  const [audience, setAudience] = useState("General");
  const [tone, setTone] = useState("Professional");
  const [slideCount, setSlideCount] = useState(8);
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState("");
  const [slides, setSlides] = useState<Slide[]>([]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [selectedTemplate, setSelectedTemplate] = useState<SlideTemplate>(
    templates[0],
  );
  const [progress, setProgress] = useState(0);
  const [imageProgress, setImageProgress] = useState({ current: 0, total: 0 });

  const hasUnsplashKey = !!localStorage.getItem("unsplash_api_key");

  const handleGenerate = async () => {
    if (!topic.trim()) return;

    const apiKey = getGroqApiKey();
    if (!apiKey) {
      setError("Groq API key is required. Please configure it in settings.");
      setStage("error");
      return;
    }

    setError("");
    setSlides([]);
    setCurrentSlideIndex(0);
    setImageProgress({ current: 0, total: 0 });

    try {
      setStage("generating");
      setProgress(10);
      const rawSlides = await generateSlidesFromTopic(
        topic,
        audience,
        tone,
        slideCount,
        apiKey,
      );
      setProgress(50);

      setStage("enhancing");
      setImageProgress({ current: 0, total: rawSlides.length });
      const enhanced = await enhanceSlidesWithImages(
        rawSlides,
        (cur, total) => {
          setImageProgress({ current: cur, total });
          setProgress(50 + Math.round((cur / total) * 45));
        },
      );

      setProgress(100);
      setSlides(enhanced);
      setStage("done");
    } catch (err) {
      console.error("Generation error:", err);
      setError(
        err instanceof Error ? err.message : "Failed to generate slides.",
      );
      setStage("error");
    }
  };

  const isProcessing = stage === "generating" || stage === "enhancing";

  return (
    <div
      className="min-h-screen bg-background"
      style={{ backgroundColor: "#0a0a14" }}
    >
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button
            type="button"
            onClick={onBack}
            data-ocid="topic.back.button"
            className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors"
          >
            <ChevronLeft size={20} />
            <span>Back</span>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Sparkles className="text-accent" size={24} />
              AI Presentation Builder
            </h1>
            <p className="text-slate-400 text-sm mt-0.5">
              Enter a topic and let AI generate a complete presentation with
              per-slide relevant images
            </p>
          </div>
        </div>

        {stage === "done" && slides.length > 0 ? (
          // ── Results view ────────────────────────────────────────────────────────────────────
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Slide preview */}
            <div className="xl:col-span-2">
              <div className={`${darkCard} p-4`}>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-slate-200">
                    Preview
                  </h2>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 bg-primary/10 px-2 py-0.5 rounded-full">
                      {slides.length} slides
                    </span>
                    {slides.filter((s) => s.imageUrl).length > 0 && (
                      <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Image size={10} />
                        {slides.filter((s) => s.imageUrl).length} images matched
                      </span>
                    )}
                  </div>
                </div>
                <SlidePreview
                  slides={slides}
                  template={selectedTemplate}
                  currentIndex={currentSlideIndex}
                  onIndexChange={setCurrentSlideIndex}
                />
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              <div className={`${darkCard} p-4`}>
                <h2 className="text-sm font-semibold text-slate-200 mb-3">
                  Template
                </h2>
                <TemplateSelector
                  templates={templates}
                  selectedTemplate={selectedTemplate}
                  onSelect={setSelectedTemplate}
                />
              </div>
              <ExportButton slides={slides} template={selectedTemplate} />
              <button
                type="button"
                onClick={() => {
                  setStage("idle");
                  setSlides([]);
                  setProgress(0);
                  setImageProgress({ current: 0, total: 0 });
                }}
                className="w-full text-sm text-slate-400 hover:text-white transition-colors py-2"
              >
                ← Generate another presentation
              </button>
            </div>
          </div>
        ) : (
          // ── Input / Loading view ──────────────────────────────────────────────────
          <div className="max-w-2xl mx-auto space-y-6">
            {/* Unsplash key notice */}
            {!hasUnsplashKey && stage === "idle" && (
              <div
                className={`${darkCard} p-3 flex items-start gap-3 border border-amber-500/20`}
              >
                <Key size={16} className="text-amber-400 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-amber-300 font-medium">
                    Using built-in Unsplash key
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Add your own Unsplash key for higher rate limits.{" "}
                    {onOpenApiKeys && (
                      <button
                        type="button"
                        onClick={onOpenApiKeys}
                        className="text-accent hover:underline"
                      >
                        Configure API Keys
                      </button>
                    )}
                  </p>
                </div>
              </div>
            )}

            {/* Topic input */}
            <div className={`${darkCard} p-6 space-y-4`}>
              <div>
                <label
                  htmlFor="topic-input"
                  className="block text-sm font-medium text-slate-200 mb-1.5"
                >
                  Presentation Topic
                </label>
                <input
                  id="topic-input"
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  onKeyDown={(e) =>
                    e.key === "Enter" && !isProcessing && handleGenerate()
                  }
                  placeholder="e.g. The Future of Renewable Energy"
                  disabled={isProcessing}
                  style={{ backgroundColor: "#1a1a2e", color: "#f8fafc" }}
                  className={inputClass}
                  data-ocid="topic.input"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="audience-select"
                    className="block text-xs font-medium text-slate-400 mb-1.5"
                  >
                    Audience
                  </label>
                  <select
                    id="audience-select"
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    disabled={isProcessing}
                    style={{ backgroundColor: "#1a1a2e", color: "#f8fafc" }}
                    className={inputClass}
                    data-ocid="topic.audience.select"
                  >
                    {[
                      "General",
                      "Technical",
                      "Executive",
                      "Students",
                      "Investors",
                    ].map((a) => (
                      <option
                        key={a}
                        value={a}
                        style={{ backgroundColor: "#1a1a2e", color: "#f8fafc" }}
                      >
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="tone-select"
                    className="block text-xs font-medium text-slate-400 mb-1.5"
                  >
                    Tone
                  </label>
                  <select
                    id="tone-select"
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    disabled={isProcessing}
                    style={{ backgroundColor: "#1a1a2e", color: "#f8fafc" }}
                    className={inputClass}
                    data-ocid="topic.tone.select"
                  >
                    {[
                      "Professional",
                      "Casual",
                      "Academic",
                      "Inspirational",
                      "Technical",
                    ].map((t) => (
                      <option
                        key={t}
                        value={t}
                        style={{ backgroundColor: "#1a1a2e", color: "#f8fafc" }}
                      >
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="slide-count-range"
                  className="block text-xs font-medium text-slate-400 mb-1.5"
                >
                  Number of Slides:{" "}
                  <span className="text-white font-semibold">{slideCount}</span>
                </label>
                <input
                  id="slide-count-range"
                  type="range"
                  min={4}
                  max={15}
                  value={slideCount}
                  onChange={(e) => setSlideCount(Number(e.target.value))}
                  disabled={isProcessing}
                  className="w-full accent-primary disabled:opacity-50"
                  data-ocid="topic.slide-count.toggle"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>4</span>
                  <span>15</span>
                </div>
              </div>
            </div>

            {/* Error */}
            {stage === "error" && error && (
              <div
                className={`${darkCard} p-4 border border-destructive/30 flex items-start gap-3`}
                data-ocid="topic.error_state"
              >
                <AlertCircle
                  size={16}
                  className="text-destructive mt-0.5 shrink-0"
                />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            {/* Progress */}
            {isProcessing && (
              <div
                className={`${darkCard} p-4 space-y-3`}
                data-ocid="topic.loading_state"
              >
                <div className="flex items-center gap-2">
                  <Loader2 size={16} className="animate-spin text-primary" />
                  <span className="text-sm text-slate-200">
                    {STAGE_LABELS[stage]}
                  </span>
                </div>
                {stage === "enhancing" && imageProgress.total > 0 && (
                  <p className="text-xs text-slate-400 pl-6">
                    Matching image {imageProgress.current} of{" "}
                    {imageProgress.total} slides…
                  </p>
                )}
                <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Generate button */}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isProcessing || !topic.trim()}
              data-ocid="topic.primary_button"
              className="w-full py-3 px-6 rounded-xl font-semibold text-sm bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {isProcessing ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  {STAGE_LABELS[stage]}
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  Generate Presentation
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default TopicMode;
