import { Download, Loader2 } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { exportToPptx } from "../services/exportService";
import type { Slide, SlideTemplate } from "../types/slide";

interface ExportButtonProps {
  slides: Slide[];
  template: SlideTemplate;
  className?: string;
}

const ExportButton: React.FC<ExportButtonProps> = ({
  slides,
  template,
  className = "",
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExport = async () => {
    if (!slides || slides.length === 0) return;

    setIsExporting(true);
    setError(null);

    try {
      const presentationTitle = slides[0]?.title || "Presentation";
      await exportToPptx(slides, template, presentationTitle);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={handleExport}
        disabled={isExporting || !slides || slides.length === 0}
        className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        style={{
          background: isExporting
            ? "rgba(99,102,241,0.5)"
            : "linear-gradient(135deg, #6366f1, #a855f7)",
          boxShadow: isExporting ? "none" : "0 4px 20px rgba(99,102,241,0.4)",
        }}
      >
        {isExporting ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            Exporting...
          </>
        ) : (
          <>
            <Download size={18} />
            Export PPTX
          </>
        )}
      </button>
      {error && (
        <p className="text-red-500 text-sm text-center max-w-xs">{error}</p>
      )}
    </div>
  );
};

export default ExportButton;
