import { useState, useRef, useCallback } from 'react';
import { Upload, FileText, Loader2, AlertCircle, Download, ChevronLeft, Scan, Brain, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import SlidePreview from '@/components/SlidePreview';
import TemplateSelector from '@/components/TemplateSelector';
import ExportButton from '@/components/ExportButton';
import LoadingSpinner from '@/components/LoadingSpinner';
import { Slide, SlideTemplate } from '@/types/slide';
import { templates } from '@/config/templates';
import { extractTextHybrid } from '@/services/pdfService';
import { generateSlidesFromOCRText, getGroqApiKey } from '@/services/aiService';

// ─── Types ────────────────────────────────────────────────────────────────────

interface PDFModeProps {
  onBack?: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

type ProcessingStep =
  | 'idle'
  | 'reading'
  | 'extracting'
  | 'ocr'
  | 'generating'
  | 'done'
  | 'error';

export default function PDFMode({ onBack }: PDFModeProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<SlideTemplate>(templates[0]);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [step, setStep] = useState<ProcessingStep>('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [extractionMethod, setExtractionMethod] = useState<'pdfjs' | 'ocr' | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(async (file: File) => {
    // Validate file type
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('Please upload a PDF file (.pdf)');
      setStep('error');
      return;
    }

    const apiKey = getGroqApiKey();
    if (!apiKey) {
      setErrorMsg(
        'A Groq API key is required to generate slides from your PDF. Please click "API Keys" in the header to add your key.'
      );
      setStep('error');
      return;
    }

    setFileName(file.name);
    setErrorMsg('');
    setSlides([]);
    setCurrentSlideIndex(0);
    setExtractionMethod(null);

    try {
      // Step 1: Read & extract text (hybrid: PDF.js → OCR.space fallback)
      setStep('reading');
      setProgressLabel('Reading PDF file…');

      setStep('extracting');
      setProgressLabel('Extracting text from PDF…');

      const { text, method } = await extractTextHybrid(file, (label) => {
        if (label.includes('OCR') || label.includes('Scanned')) {
          setStep('ocr');
        }
        setProgressLabel(label);
      });

      setExtractionMethod(method);

      if (!text || text.trim().length < 20) {
        throw new Error(
          'Could not extract any readable content from this PDF. ' +
            'The file may be password-protected, corrupted, or contain only non-text elements.'
        );
      }

      // Step 2: Generate slides with Groq AI (no image enhancement for PDF mode)
      setStep('generating');
      setProgressLabel(
        method === 'ocr'
          ? 'OCR complete — generating slides with AI…'
          : 'Text extracted — generating slides with AI…'
      );

      const baseName = file.name.replace(/\.pdf$/i, '');
      const generatedSlides = await generateSlidesFromOCRText(text, baseName, apiKey);

      if (generatedSlides.length === 0) {
        throw new Error('AI could not generate slides from the extracted content. Please try again.');
      }

      // No image enhancement for PDF mode — use slides directly
      setSlides(generatedSlides);
      setCurrentSlideIndex(0);
      setStep('done');
      setProgressLabel('');
    } catch (err: unknown) {
      console.error('PDF processing error:', err);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while processing the PDF. Please try again.'
      );
      setStep('error');
      setProgressLabel('');
    }
  }, []);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleReset = () => {
    setSlides([]);
    setStep('idle');
    setErrorMsg('');
    setFileName('');
    setProgressLabel('');
    setCurrentSlideIndex(0);
    setExtractionMethod(null);
  };

  const isProcessing = ['reading', 'extracting', 'ocr', 'generating'].includes(step);

  // ── Progress mapping ─────────────────────────────────────────────────────────

  const progressValue =
    step === 'reading'
      ? 8
      : step === 'extracting'
        ? 25
        : step === 'ocr'
          ? 50
          : step === 'generating'
            ? 80
            : 0;

  // ── Render ──────────────────────────────────────────────────────────────────

  if (isProcessing) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
        <LoadingSpinner status={progressLabel} progress={progressValue} />
        <div className="text-center space-y-1">
          <p className="text-muted-foreground text-sm">{progressLabel}</p>
          {step === 'ocr' && (
            <p className="text-xs text-muted-foreground/70">
              Using OCR.space API for high-accuracy text extraction…
            </p>
          )}
          {step === 'generating' && (
            <p className="text-xs text-muted-foreground/70">
              Groq AI is faithfully extracting all content — formulas, tables, diagrams, and text…
            </p>
          )}
        </div>
      </div>
    );
  }

  if (step === 'done' && slides.length > 0) {
    return (
      <div className="space-y-6">
        {/* Header row */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            {onBack && (
              <Button variant="ghost" size="sm" onClick={onBack}>
                <ChevronLeft className="w-4 h-4 mr-1" />
                Back
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={handleReset}>
              <Upload className="w-4 h-4 mr-1" />
              Upload Another
            </Button>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileText className="w-4 h-4" />
              <span className="truncate max-w-[200px]">{fileName}</span>
              <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                {slides.length} slides
              </span>
              {extractionMethod && (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    extractionMethod === 'ocr'
                      ? 'bg-amber-500/10 text-amber-400'
                      : 'bg-emerald-500/10 text-emerald-400'
                  }`}
                >
                  {extractionMethod === 'ocr' ? '🔍 OCR' : '📄 Text'}
                </span>
              )}
              <span className="text-xs bg-violet-500/10 text-violet-400 px-2 py-0.5 rounded-full">
                📝 Text-only
              </span>
            </div>
          </div>
          <ExportButton slides={slides} template={selectedTemplate} />
        </div>

        {/* Template selector */}
        <TemplateSelector
          templates={templates}
          selectedTemplate={selectedTemplate}
          onSelect={setSelectedTemplate}
        />

        {/* Slide preview */}
        <SlidePreview
          slides={slides}
          template={selectedTemplate}
          currentIndex={currentSlideIndex}
          onIndexChange={setCurrentSlideIndex}
        />
      </div>
    );
  }

  if (step === 'error') {
    return (
      <div className="space-y-4">
        {onBack && (
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
        )}
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
        <Button onClick={handleReset} variant="outline">
          Try Again
        </Button>
      </div>
    );
  }

  // ── Idle / Upload UI ─────────────────────────────────────────────────────────

  return (
    <div className="space-y-8">
      {onBack && (
        <Button variant="ghost" size="sm" onClick={onBack} className="mb-2">
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
      )}

      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
        className={`
          relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200
          ${isDragging
            ? 'border-primary bg-primary/5 scale-[1.01]'
            : 'border-border hover:border-primary/50 hover:bg-primary/5'
          }
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={handleFileInputChange}
        />
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Upload className="w-8 h-8 text-primary" />
          </div>
          <div>
            <p className="text-lg font-semibold text-foreground">
              {isDragging ? 'Drop your PDF here' : 'Upload a PDF'}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              Drag & drop or click to browse — supports text-based and scanned PDFs
            </p>
          </div>
          <Button variant="outline" size="sm" className="pointer-events-none">
            Choose File
          </Button>
        </div>
      </div>

      {/* Feature info cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-4 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-primary">
            <Brain className="w-5 h-5" />
            <span className="font-semibold text-sm">Faithful Extraction</span>
          </div>
          <p className="text-xs text-muted-foreground">
            All text, headings, bullet points, and tables are extracted exactly as they appear — no summarisation.
          </p>
        </div>
        <div className="glass-card p-4 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-amber-400">
            <Zap className="w-5 h-5" />
            <span className="font-semibold text-sm">Formula Preservation</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Mathematical and chemical formulas (E = mc², H₂O, ∑xᵢ) are preserved as plain Unicode text on slides.
          </p>
        </div>
        <div className="glass-card p-4 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-emerald-400">
            <Scan className="w-5 h-5" />
            <span className="font-semibold text-sm">Diagram Flow Slides</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Block diagrams and architecture flows get dedicated slides with structured text-based arrow notation (→).
          </p>
        </div>
      </div>

      {/* Pipeline visualization */}
      <div className="glass-card rounded-xl p-5">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">
          Processing Pipeline
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          {[
            { icon: Upload, label: 'Upload PDF' },
            { icon: FileText, label: 'Extract Text' },
            { icon: Scan, label: 'OCR Fallback' },
            { icon: Brain, label: 'AI Structures Slides' },
            { icon: Download, label: 'Export PPTX' },
          ].map(({ icon: Icon, label }, i, arr) => (
            <div key={label} className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icon className="w-3.5 h-3.5 text-primary" />
                <span>{label}</span>
              </div>
              {i < arr.length - 1 && (
                <span className="text-muted-foreground/40 text-xs">→</span>
              )}
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground/60 mt-3">
          ✦ Text-only output — no images fetched. Formulas preserved as Unicode. Diagrams rendered as text flows.
        </p>
      </div>
    </div>
  );
}
