import { FileText, Sparkles, Zap } from "lucide-react";
import type React from "react";

interface HeroSectionProps {
  onTopicClick: () => void;
  onPDFClick: () => void;
}

const HeroSection: React.FC<HeroSectionProps> = ({
  onTopicClick,
  onPDFClick,
}) => {
  return (
    <section className="relative py-20 px-4 text-center overflow-hidden">
      {/* Background image */}
      <div
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: "url(/assets/generated/hero-bg.dim_1920x600.png)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0.3,
        }}
      />

      {/* Gradient overlay */}
      <div
        className="absolute inset-0 z-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(10,10,20,0) 0%, rgba(10,10,20,0.8) 100%)",
        }}
      />

      <div className="relative z-10 max-w-4xl mx-auto">
        {/* Badge pills */}
        <div className="flex flex-wrap justify-center gap-3 mb-8">
          {[
            { icon: <Sparkles size={14} />, label: "AI-Powered" },
            { icon: <FileText size={14} />, label: "OCR-Enabled" },
            { icon: <Zap size={14} />, label: "Instant Export" },
          ].map(({ icon, label }) => (
            <span
              key={label}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
              style={{
                background: "rgba(99,102,241,0.15)",
                border: "1px solid rgba(99,102,241,0.35)",
                color: "#a5b4fc",
                fontFamily: "Inter, sans-serif",
              }}
            >
              {icon}
              {label}
            </span>
          ))}
        </div>

        {/* Headline */}
        <h1
          className="text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-tight mb-6"
          style={{
            fontFamily: "Syne, sans-serif",
            background:
              "linear-gradient(135deg, #f8fafc 0%, #a5b4fc 50%, #c084fc 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Turn Ideas Into
          <br />
          Stunning Slides
        </h1>

        {/* Subtitle */}
        <p
          className="text-lg sm:text-xl max-w-2xl mx-auto mb-10"
          style={{
            color: "#94a3b8",
            fontFamily: "Inter, sans-serif",
            lineHeight: 1.7,
          }}
        >
          Generate professional presentations from any topic or document.
          Powered by Groq AI with OCR support for handwritten notes and PDFs.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            type="button"
            onClick={onTopicClick}
            className="px-8 py-4 rounded-2xl text-base font-bold text-white transition-all hover:scale-105 hover:shadow-2xl"
            style={{
              background: "linear-gradient(135deg, #6366f1, #a855f7)",
              boxShadow: "0 8px 30px rgba(99,102,241,0.4)",
              fontFamily: "Inter, sans-serif",
            }}
          >
            ✨ Generate from Topic
          </button>
          <button
            type="button"
            onClick={onPDFClick}
            className="px-8 py-4 rounded-2xl text-base font-bold transition-all hover:scale-105"
            style={{
              background: "rgba(255,255,255,0.07)",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "#f8fafc",
              fontFamily: "Inter, sans-serif",
            }}
          >
            📄 Upload PDF / Image
          </button>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
