import ExportButton from "@/components/ExportButton";
import LoadingSpinner from "@/components/LoadingSpinner";
import SlidePreview from "@/components/SlidePreview";
import TemplateSelector from "@/components/TemplateSelector";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { templates } from "@/config/templates";
import { generateSlidesFromOCRText, getGroqApiKey } from "@/services/aiService";
import { recognizeText } from "@/services/ocrService";
import { extractPdfPagesWithDiagrams } from "@/services/pdfService";
import type { Slide, SlideTemplate } from "@/types/slide";
import {
  AlertCircle,
  Brain,
  ChevronLeft,
  Download,
  FileImage,
  FileText,
  ImageIcon,
  Loader2,
  Scan,
  Upload,
  Zap,
} from "lucide-react";
import { useCallback, useRef, useState } from "react";

// ─── Types ──────────────────────────────────────────────────────────────────────────────

interface PDFModeProps {
  onBack?: () => void;
}

type ProcessingStep =
  | "idle"
  | "reading"
  | "extracting"
  | "ocr"
  | "generating"
  | "done"
  | "error";

type FileMode = "pdf" | "image";

// ─── Component ────────────────────────────────────────────────────────────────────────────

export default function PDFMode({ onBack }: PDFModeProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<SlideTemplate>(
    templates[0],
  );
  const [slides, setSlides] = useState<Slide[]>([]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [step, setStep] = useState<ProcessingStep>("idle");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const [progressLabel, setProgressLabel] = useState("");
  const [extractionMethod, setExtractionMethod] = useState<
    "pdfjs" | "ocr" | "image-ocr" | null
  >(null);
  const [activeTab, setActiveTab] = useState<FileMode>("pdf");

  const pdfInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // ── Process PDF ──────────────────────────────────────────────────────────────
  const processPdf = useCallback(async (file: File) => {
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setErrorMsg("Please upload a PDF file (.pdf)");
      setStep("error");
      return;
    }

    const apiKey = getGroqApiKey();
    if (!apiKey) {
      setErrorMsg(
        'A Groq API key is required to generate slides. Please click "API Keys" in the header to add your key.',
      );
      setStep("error");
      return;
    }

    setFileName(file.name);
    setErrorMsg("");
    setSlides([]);
    setCurrentSlideIndex(0);
    setExtractionMethod(null);

    try {
      setStep("extracting");
      setProgressLabel("Extracting text and diagrams from PDF…");

      const { pages, combinedText, method } = await extractPdfPagesWithDiagrams(
        file,
        (label) => {
          if (label.includes("OCR") || label.includes("Scanned")) {
            setStep("ocr");
          }
          setProgressLabel(label);
        },
      );

      setExtractionMethod(method);

      if (!combinedText || combinedText.trim().length < 20) {
        throw new Error(
          "Could not extract any readable content from this PDF. " +
            "The file may be password-protected, corrupted, or contain only non-text elements.",
        );
      }

      setStep("generating");
      setProgressLabel(
        method === "ocr"
          ? "OCR complete — generating slides with AI…"
          : "Text extracted — generating slides with AI…",
      );

      const baseName = file.name.replace(/\.pdf$/i, "");
      const generatedSlides = await generateSlidesFromOCRText(
        combinedText,
        baseName,
        apiKey,
        pages,
      );

      if (generatedSlides.length === 0) {
        throw new Error(
          "AI could not generate slides from the extracted content. Please try again.",
        );
      }

      setSlides(generatedSlides);
      setCurrentSlideIndex(0);
      setStep("done");
      setProgressLabel("");
    } catch (err: unknown) {
      console.error("PDF processing error:", err);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while processing the PDF.",
      );
      setStep("error");
      setProgressLabel("");
    }
  }, []);

  // ── Process Image ─────────────────────────────────────────────────────────────
  const processImage = useCallback(async (file: File) => {
    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    const validExts = [".png", ".jpg", ".jpeg", ".webp"];
    const lower = file.name.toLowerCase();
    if (
      !validTypes.includes(file.type) &&
      !validExts.some((ext) => lower.endsWith(ext))
    ) {
      setErrorMsg("Please upload an image file (PNG, JPG, JPEG, or WebP).");
      setStep("error");
      return;
    }

    const apiKey = getGroqApiKey();
    if (!apiKey) {
      setErrorMsg(
        'A Groq API key is required to generate slides. Please click "API Keys" in the header to add your key.',
      );
      setStep("error");
      return;
    }

    setFileName(file.name);
    setErrorMsg("");
    setSlides([]);
    setCurrentSlideIndex(0);
    setExtractionMethod(null);

    try {
      setStep("ocr");
      setProgressLabel("Reading image — running OCR…");

      // Convert File to base64 data URL
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error("Failed to read image file"));
        reader.readAsDataURL(file);
      });

      setProgressLabel("Extracting text from image via OCR…");
      const text = await recognizeText(dataUrl);

      setExtractionMethod("image-ocr");

      if (!text || text.trim().length < 10) {
        throw new Error(
          "Could not extract readable text from this image. " +
            "Please ensure the image contains clear, legible text.",
        );
      }

      setStep("generating");
      setProgressLabel("OCR complete — generating slides with AI…");

      const baseName = file.name.replace(/\.(png|jpe?g|webp)$/i, "");
      const generatedSlides = await generateSlidesFromOCRText(
        text,
        baseName,
        apiKey,
      );

      if (generatedSlides.length === 0) {
        throw new Error(
          "AI could not generate slides from the extracted content. Please try again.",
        );
      }

      setSlides(generatedSlides);
      setCurrentSlideIndex(0);
      setStep("done");
      setProgressLabel("");
    } catch (err: unknown) {
      console.error("Image processing error:", err);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while processing the image.",
      );
      setStep("error");
      setProgressLabel("");
    }
  }, []);

  const handlePdfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processPdf(file);
    e.target.value = "";
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processImage(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (activeTab === "pdf") {
      processPdf(file);
    } else {
      processImage(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleReset = () => {
    setSlides([]);
    setStep("idle");
    setErrorMsg("");
    setFileName("");
    setProgressLabel("");
    setCurrentSlideIndex(0);
    setExtractionMethod(null);
  };

  const isProcessing = ["reading", "extracting", "ocr", "generating"].includes(
    step,
  );

  const progressValue =
    step === "reading"
      ? 8
      : step === "extracting"
        ? 25
        : step === "ocr"
          ? 50
          : step === "generating"
            ? 80
            : 0;

  if (isProcessing) {
    return (
      <div
        className="flex flex-col items-center justify-center min-h-[60vh] gap-6"
        style={{ backgroundColor: "#0a0a14" }}
      >
        <LoadingSpinner status={progressLabel} progress={progressValue} />
        <div className="text-center space-y-1">
          <p className="text-slate-400 text-sm">{progressLabel}</p>
          {step === "ocr" && (
            <p className="text-xs text-slate-500">
              Using OCR.space API for high-accuracy text extraction…
            </p>
          )}
          {step === "generating" && (
            <p className="text-xs text-slate-500">
              Groq AI is faithfully extracting all content — formulas, tables,
              diagrams, and text…
            </p>
          )}
        </div>
      </div>
    );
  }

  if (step === "done" && slides.length > 0) {
    return (
      <div className="space-y-6" style={{ backgroundColor: "#0a0a14" }}>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            {onBack && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onBack}
                className="text-slate-300 hover:text-white"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Back
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="text-slate-300 hover:text-white"
            >
              <Upload className="w-4 h-4 mr-1" />
              Upload Another
            </Button>
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <FileText className="w-4 h-4" />
              <span className="truncate max-w-[200px] text-slate-200">
                {fileName}
              </span>
              <span className="text-xs bg-violet-500/20 text-violet-300 px-2 py-0.5 rounded-full">
                {slides.length} slides
              </span>
              {extractionMethod && (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    extractionMethod === "ocr" ||
                    extractionMethod === "image-ocr"
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  {extractionMethod === "pdfjs" ? "📄 Text" : "🔍 OCR"}
                </span>
              )}
              <span className="text-xs bg-violet-500/10 text-violet-400 px-2 py-0.5 rounded-full">
                📝 Text-only
              </span>
            </div>
          </div>
          <ExportButton slides={slides} template={selectedTemplate} />
        </div>

        <TemplateSelector
          templates={templates}
          selectedTemplate={selectedTemplate}
          onSelect={setSelectedTemplate}
        />

        <SlidePreview
          slides={slides}
          template={selectedTemplate}
          currentIndex={currentSlideIndex}
          onIndexChange={setCurrentSlideIndex}
        />
      </div>
    );
  }

  if (step === "error") {
    return (
      <div
        className="space-y-4"
        style={{
          backgroundColor: "#0a0a14",
          minHeight: "100vh",
          padding: "1.5rem",
        }}
      >
        {onBack && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="text-slate-300 hover:text-white"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
        )}
        <Alert variant="destructive" className="border-red-800 bg-red-950/50">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-red-300">
            {errorMsg}
          </AlertDescription>
        </Alert>
        <Button
          onClick={handleReset}
          variant="outline"
          className="border-slate-600 text-slate-200 hover:bg-slate-800"
        >
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8" style={{ backgroundColor: "#0a0a14" }}>
      {onBack && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="mb-2 text-slate-300 hover:text-white"
          data-ocid="pdf_mode.back.button"
        >
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
      )}

      {/* Tab switcher */}
      <div
        className="flex rounded-xl p-1 gap-1"
        style={{
          backgroundColor: "#12121f",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab("pdf")}
          data-ocid="pdf_mode.pdf_tab.tab"
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
            activeTab === "pdf"
              ? "bg-violet-600 text-white shadow-lg"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
          }`}
        >
          <FileText className="w-4 h-4" />
          Upload PDF
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("image")}
          data-ocid="pdf_mode.image_tab.tab"
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
            activeTab === "image"
              ? "bg-violet-600 text-white shadow-lg"
              : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          Upload Image
        </button>
      </div>

      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() =>
          activeTab === "pdf"
            ? pdfInputRef.current?.click()
            : imageInputRef.current?.click()
        }
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ")
            activeTab === "pdf"
              ? pdfInputRef.current?.click()
              : imageInputRef.current?.click();
        }}
        data-ocid="pdf_mode.upload.dropzone"
        className={`
          relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200
          ${
            isDragging
              ? "border-violet-500 scale-[1.01]"
              : "hover:border-violet-500/50"
          }
        `}
        style={{
          backgroundColor: isDragging
            ? "rgba(139, 92, 246, 0.08)"
            : "rgba(255,255,255,0.02)",
          borderColor: isDragging
            ? "rgb(139, 92, 246)"
            : "rgba(255,255,255,0.12)",
        }}
      >
        {/* Hidden file inputs */}
        <input
          ref={pdfInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={handlePdfChange}
          data-ocid="pdf_mode.pdf.upload_button"
        />
        <input
          ref={imageInputRef}
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp,.png,.jpg,.jpeg,.webp"
          className="hidden"
          onChange={handleImageChange}
          data-ocid="pdf_mode.image.upload_button"
        />

        <div className="flex flex-col items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center"
            style={{ backgroundColor: "rgba(139, 92, 246, 0.15)" }}
          >
            {activeTab === "pdf" ? (
              <FileText className="w-8 h-8 text-violet-400" />
            ) : (
              <FileImage className="w-8 h-8 text-violet-400" />
            )}
          </div>
          <div>
            <p className="text-lg font-semibold text-white">
              {isDragging
                ? activeTab === "pdf"
                  ? "Drop your PDF here"
                  : "Drop your image here"
                : activeTab === "pdf"
                  ? "Upload a PDF"
                  : "Upload an Image"}
            </p>
            <p className="text-sm text-slate-400 mt-1">
              {activeTab === "pdf"
                ? "Drag & drop or click to browse — supports text-based and scanned PDFs"
                : "Drag & drop or click to browse — supports PNG, JPG, JPEG, WebP"}
            </p>
            {activeTab === "image" && (
              <p className="text-xs text-slate-500 mt-1">
                Text and handwriting in the image will be extracted via OCR
              </p>
            )}
          </div>
          <div
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 pointer-events-none"
            style={{
              backgroundColor: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.12)",
            }}
          >
            Choose File
          </div>

          {/* Accepted formats badge */}
          <div className="flex gap-2 flex-wrap justify-center mt-1">
            {activeTab === "pdf" ? (
              <span
                className="text-xs px-2 py-0.5 rounded-full text-violet-300"
                style={{ backgroundColor: "rgba(139,92,246,0.15)" }}
              >
                .pdf
              </span>
            ) : (
              ["PNG", "JPG", "JPEG", "WebP"].map((fmt) => (
                <span
                  key={fmt}
                  className="text-xs px-2 py-0.5 rounded-full text-violet-300"
                  style={{ backgroundColor: "rgba(139,92,246,0.15)" }}
                >
                  .{fmt.toLowerCase()}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Feature info cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          className="p-4 rounded-xl space-y-2"
          style={{
            backgroundColor: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.07)",
          }}
        >
          <div className="flex items-center gap-2 text-violet-400">
            <Brain className="w-5 h-5" />
            <span className="font-semibold text-sm text-slate-200">
              Faithful Extraction
            </span>
          </div>
          <p className="text-xs text-slate-500">
            All text, headings, bullet points, and tables are extracted exactly
            as they appear — no summarisation.
          </p>
        </div>
        <div
          className="p-4 rounded-xl space-y-2"
          style={{
            backgroundColor: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.07)",
          }}
        >
          <div className="flex items-center gap-2 text-amber-400">
            <Zap className="w-5 h-5" />
            <span className="font-semibold text-sm text-slate-200">
              Formula Preservation
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Mathematical and chemical formulas (E = mc², H₂O, ∑xᵢ) are preserved
            as plain Unicode text on slides.
          </p>
        </div>
        <div
          className="p-4 rounded-xl space-y-2"
          style={{
            backgroundColor: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.07)",
          }}
        >
          <div className="flex items-center gap-2 text-emerald-400">
            <Scan className="w-5 h-5" />
            <span className="font-semibold text-sm text-slate-200">
              Diagram Flow Slides
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Diagrams detected in the PDF are cropped and embedded directly in
            the relevant slide alongside the extracted text.
          </p>
        </div>
      </div>

      {/* Pipeline visualization */}
      <div
        className="rounded-xl p-5"
        style={{
          backgroundColor: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.07)",
        }}
      >
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
          Processing Pipeline
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          {(activeTab === "pdf"
            ? [
                { icon: Upload, label: "Upload PDF" },
                { icon: FileText, label: "Extract Text" },
                { icon: Scan, label: "OCR Fallback" },
                { icon: Brain, label: "AI Structures Slides" },
                { icon: Download, label: "Export PPTX" },
              ]
            : [
                { icon: ImageIcon, label: "Upload Image" },
                { icon: Scan, label: "OCR Extraction" },
                { icon: Brain, label: "AI Structures Slides" },
                { icon: Download, label: "Export PPTX" },
              ]
          ).map(({ icon: Icon, label }, i, arr) => (
            <div key={label} className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Icon className="w-3.5 h-3.5 text-violet-400" />
                <span>{label}</span>
              </div>
              {i < arr.length - 1 && (
                <span className="text-slate-600 text-xs">→</span>
              )}
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-600 mt-3">
          ❖ Text-only output — no images fetched. Formulas preserved as Unicode.
          Diagrams rendered as text flows.
        </p>
      </div>
    </div>
  );
}
