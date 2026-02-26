import React, { useState } from 'react';
import { Sparkles, ChevronLeft, Loader2, AlertCircle, Key, Image } from 'lucide-react';
import { Slide, SlideTemplate } from '../types/slide';
import { generateSlidesFromTopic, getGroqApiKey } from '../services/aiService';
import { enhanceSlidesWithImages } from '../utils/slideEnhancer';
import SlidePreview from '../components/SlidePreview';
import TemplateSelector from '../components/TemplateSelector';
import ExportButton from '../components/ExportButton';
import { templates } from '../config/templates';

interface TopicModeProps {
  onBack: () => void;
  onOpenApiKeys?: () => void;
}

type Stage = 'idle' | 'generating' | 'enhancing' | 'done' | 'error';

const STAGE_LABELS: Record<Stage, string> = {
  idle: '',
  generating: 'Generating slides with AI…',
  enhancing: 'Fetching per-slide Unsplash images…',
  done: 'Done!',
  error: 'An error occurred.',
};

const inputClass =
  'w-full border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 text-sm transition-colors';

const TopicMode: React.FC<TopicModeProps> = ({ onBack, onOpenApiKeys }) => {
  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState('General');
  const [tone, setTone] = useState('Professional');
  const [slideCount, setSlideCount] = useState(8);
  const [stage, setStage] = useState<Stage>('idle');
  const [error, setError] = useState('');
  const [slides, setSlides] = useState<Slide[]>([]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [selectedTemplate, setSelectedTemplate] = useState<SlideTemplate>(templates[0]);
  const [progress, setProgress] = useState(0);
  const [imageProgress, setImageProgress] = useState({ current: 0, total: 0 });

  const hasUnsplashKey = !!localStorage.getItem('unsplash_api_key');

  const handleGenerate = async () => {
    if (!topic.trim()) return;

    const apiKey = getGroqApiKey();
    if (!apiKey) {
      setError('Groq API key is required. Please configure it in settings.');
      setStage('error');
      return;
    }

    setError('');
    setSlides([]);
    setCurrentSlideIndex(0);
    setImageProgress({ current: 0, total: 0 });

    try {
      setStage('generating');
      setProgress(10);
      const rawSlides = await generateSlidesFromTopic(topic, audience, tone, slideCount, apiKey);
      setProgress(50);

      setStage('enhancing');
      setImageProgress({ current: 0, total: rawSlides.length });
      // Pass only the slides array — each slide uses its own title/content for image matching
      const enhanced = await enhanceSlidesWithImages(rawSlides, (cur, total) => {
        setImageProgress({ current: cur, total });
        setProgress(50 + Math.round((cur / total) * 45));
      });

      setProgress(100);
      setSlides(enhanced);
      setStage('done');
    } catch (err) {
      console.error('Generation error:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate slides.');
      setStage('error');
    }
  };

  const isProcessing = stage === 'generating' || stage === 'enhancing';

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronLeft size={20} />
            <span>Back</span>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Sparkles className="text-accent" size={24} />
              AI Presentation Builder
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              Enter a topic and let AI generate a complete presentation with per-slide relevant images
            </p>
          </div>
        </div>

        {stage === 'done' && slides.length > 0 ? (
          // ── Results view ──────────────────────────────────────────────────
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Slide preview */}
            <div className="xl:col-span-2">
              <div className="glass-card p-4 rounded-xl">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-foreground">Preview</h2>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground bg-primary/10 px-2 py-0.5 rounded-full">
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
              <div className="glass-card p-4 rounded-xl">
                <h2 className="text-sm font-semibold text-foreground mb-3">Template</h2>
                <TemplateSelector
                  templates={templates}
                  selectedTemplate={selectedTemplate}
                  onSelect={setSelectedTemplate}
                />
              </div>
              <ExportButton slides={slides} template={selectedTemplate} />
              <button
                onClick={() => {
                  setStage('idle');
                  setSlides([]);
                  setProgress(0);
                  setImageProgress({ current: 0, total: 0 });
                }}
                className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors py-2"
              >
                ← Generate another presentation
              </button>
            </div>
          </div>
        ) : (
          // ── Input / Loading view ──────────────────────────────────────────
          <div className="max-w-2xl mx-auto space-y-6">
            {/* Unsplash key notice */}
            {!hasUnsplashKey && stage === 'idle' && (
              <div className="glass-card p-3 rounded-xl flex items-start gap-3 border border-amber-500/20">
                <Key size={16} className="text-amber-400 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-amber-300 font-medium">Using built-in Unsplash key</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Add your own Unsplash key for higher rate limits.{' '}
                    {onOpenApiKeys && (
                      <button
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
            <div className="glass-card p-6 rounded-xl space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Presentation Topic
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !isProcessing && handleGenerate()}
                  placeholder="e.g. The Future of Renewable Energy"
                  disabled={isProcessing}
                  style={{ backgroundColor: '#1a1a2e', color: '#f8fafc' }}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Audience
                  </label>
                  <select
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    disabled={isProcessing}
                    style={{ backgroundColor: '#1a1a2e', color: '#f8fafc' }}
                    className={inputClass}
                  >
                    {['General', 'Technical', 'Executive', 'Students', 'Investors'].map((a) => (
                      <option key={a} value={a} style={{ backgroundColor: '#1a1a2e', color: '#f8fafc' }}>{a}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Tone
                  </label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    disabled={isProcessing}
                    style={{ backgroundColor: '#1a1a2e', color: '#f8fafc' }}
                    className={inputClass}
                  >
                    {['Professional', 'Casual', 'Academic', 'Inspirational', 'Technical'].map((t) => (
                      <option key={t} value={t} style={{ backgroundColor: '#1a1a2e', color: '#f8fafc' }}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Number of Slides: <span className="text-foreground font-semibold">{slideCount}</span>
                </label>
                <input
                  type="range"
                  min={4}
                  max={15}
                  value={slideCount}
                  onChange={(e) => setSlideCount(Number(e.target.value))}
                  disabled={isProcessing}
                  className="w-full accent-primary disabled:opacity-50"
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>4</span>
                  <span>15</span>
                </div>
              </div>
            </div>

            {/* Error */}
            {stage === 'error' && error && (
              <div className="glass-card p-4 rounded-xl border border-destructive/30 flex items-start gap-3">
                <AlertCircle size={16} className="text-destructive mt-0.5 shrink-0" />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            {/* Progress */}
            {isProcessing && (
              <div className="glass-card p-4 rounded-xl space-y-3">
                <div className="flex items-center gap-2">
                  <Loader2 size={16} className="animate-spin text-primary" />
                  <span className="text-sm text-foreground">{STAGE_LABELS[stage]}</span>
                </div>
                {stage === 'enhancing' && imageProgress.total > 0 && (
                  <p className="text-xs text-muted-foreground pl-6">
                    Matching image {imageProgress.current} of {imageProgress.total} slides…
                  </p>
                )}
                <div className="w-full bg-border rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Generate button */}
            <button
              onClick={handleGenerate}
              disabled={isProcessing || !topic.trim()}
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
