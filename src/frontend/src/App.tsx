import {
  Brain,
  Download,
  FileText,
  Heart,
  Image,
  Sparkles,
  Wand2,
  Zap,
} from "lucide-react";
import React, { useState } from "react";
import ApiKeyModal from "./components/ApiKeyModal";
import FeatureCard from "./components/FeatureCard";
import Header from "./components/Header";
import HeroSection from "./components/HeroSection";
import PDFMode from "./pages/PDFMode";
import TopicMode from "./pages/TopicMode";

type AppMode = "home" | "topic" | "pdf";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Enter your topic or PDF",
    desc: "Type any topic or upload a PDF / image document you want to present.",
    color: "text-violet-400",
    bg: "bg-violet-900/30",
  },
  {
    step: "02",
    title: "AI generates slides + images",
    desc: "Groq LLaMA 3 creates structured content and Unsplash fetches a relevant photo for every slide.",
    color: "text-pink-400",
    bg: "bg-pink-900/30",
  },
  {
    step: "03",
    title: "Export to PowerPoint",
    desc: "Download a fully formatted .pptx file with images embedded, ready to open in PowerPoint.",
    color: "text-teal-400",
    bg: "bg-teal-900/30",
  },
];

const FEATURES = [
  {
    icon: Brain,
    title: "Groq AI (LLaMA 3)",
    description:
      "Ultra-fast AI generates structured, relevant slide content with real data and statistics.",
    iconColor: "#a5b4fc",
    iconBg: "rgba(99,102,241,0.2)",
  },
  {
    icon: Image,
    title: "Unsplash Images",
    description:
      "Every slide automatically gets a relevant, high-quality Unsplash photo matched to its content.",
    iconColor: "#6ee7b7",
    iconBg: "rgba(16,185,129,0.2)",
  },
  {
    icon: Download,
    title: "PowerPoint Export",
    description:
      "Export to a properly structured .pptx file with images embedded, opens perfectly in PowerPoint.",
    iconColor: "#f9a8d4",
    iconBg: "rgba(236,72,153,0.2)",
  },
  {
    icon: Zap,
    title: "OCR Pipeline",
    description:
      "OCR.space API extracts text from scanned PDFs and handwritten notes with AI correction.",
    iconColor: "#fcd34d",
    iconBg: "rgba(245,158,11,0.2)",
  },
];

export default function App() {
  const [mode, setMode] = useState<AppMode>("home");
  const [apiModalOpen, setApiModalOpen] = useState(false);

  if (mode === "topic") {
    return (
      <TopicMode
        onBack={() => setMode("home")}
        onOpenApiKeys={() => setApiModalOpen(true)}
      />
    );
  }

  if (mode === "pdf") {
    return <PDFMode onBack={() => setMode("home")} />;
  }

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        background:
          "linear-gradient(135deg, #0a0a14 0%, #0f0a1e 50%, #0a0a14 100%)",
        color: "#f8fafc",
      }}
    >
      {/* Decorative gradient orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div
          className="absolute -top-32 -left-32 w-[600px] h-[600px] rounded-full opacity-20"
          style={{
            background: "radial-gradient(circle, #6366f1 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full opacity-15"
          style={{
            background: "radial-gradient(circle, #a855f7 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute bottom-0 left-1/4 w-[400px] h-[400px] rounded-full opacity-10"
          style={{
            background: "radial-gradient(circle, #06b6d4 0%, transparent 70%)",
          }}
        />
      </div>

      {/* Header */}
      <Header onOpenApiKeys={() => setApiModalOpen(true)} />

      {/* API Key Modal */}
      <ApiKeyModal
        isOpen={apiModalOpen}
        onClose={() => setApiModalOpen(false)}
      />

      {/* Main content */}
      <main className="relative z-10 flex-1">
        {/* Hero Section */}
        <HeroSection
          onTopicClick={() => setMode("topic")}
          onPDFClick={() => setMode("pdf")}
        />

        {/* Feature Cards */}
        <section className="max-w-5xl mx-auto px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FeatureCard
              icon={<Wand2 size={28} color="#a5b4fc" />}
              title="Generate from Topic"
              description="Type any topic and let our AI craft a complete, professional presentation with structured slides, real Unsplash images on every slide, and speaker notes — ready in seconds."
              ctaLabel="Start Creating →"
              onClick={() => setMode("topic")}
            />
            <FeatureCard
              icon={<FileText size={28} color="#6ee7b7" />}
              title="Convert from PDF / Image"
              description="Upload any PDF or image — including handwritten notes — and our OCR pipeline extracts the text, corrects it with AI, and transforms it into polished slides."
              ctaLabel="Upload Document →"
              onClick={() => setMode("pdf")}
            />
          </div>
        </section>

        {/* Features Grid */}
        <section className="max-w-5xl mx-auto px-6 py-8">
          <h3
            className="text-2xl font-bold text-center mb-8"
            style={{ fontFamily: "Syne, sans-serif", color: "#f8fafc" }}
          >
            Everything you need
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl p-5 transition-all hover:-translate-y-1"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center mb-4"
                  style={{ background: feature.iconBg }}
                >
                  <feature.icon size={20} color={feature.iconColor} />
                </div>
                <h4
                  className="font-semibold mb-2"
                  style={{ fontFamily: "Syne, sans-serif", color: "#f8fafc" }}
                >
                  {feature.title}
                </h4>
                <p
                  className="text-sm leading-relaxed"
                  style={{ color: "#64748b", fontFamily: "Inter, sans-serif" }}
                >
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="max-w-5xl mx-auto px-6 py-10 mb-8">
          <div
            className="rounded-3xl p-10"
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <h3
              className="text-2xl font-bold text-center mb-10"
              style={{ fontFamily: "Syne, sans-serif", color: "#f8fafc" }}
            >
              How it works
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {HOW_IT_WORKS.map((item, idx) => (
                <div key={item.step} className="text-center relative">
                  {idx < HOW_IT_WORKS.length - 1 && (
                    <div
                      className="hidden md:block absolute top-8 left-[calc(50%+2rem)] right-[-50%] h-px"
                      style={{
                        background:
                          "linear-gradient(90deg, rgba(99,102,241,0.4), transparent)",
                      }}
                    />
                  )}
                  <div
                    className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
                    style={{
                      background: "rgba(99,102,241,0.15)",
                      border: "1px solid rgba(99,102,241,0.3)",
                    }}
                  >
                    <span
                      className="text-2xl font-bold"
                      style={{
                        fontFamily: "Syne, sans-serif",
                        color: "#a5b4fc",
                      }}
                    >
                      {item.step}
                    </span>
                  </div>
                  <h4
                    className="font-semibold mb-2"
                    style={{ fontFamily: "Syne, sans-serif", color: "#f8fafc" }}
                  >
                    {item.title}
                  </h4>
                  <p
                    className="text-sm leading-relaxed"
                    style={{
                      color: "#64748b",
                      fontFamily: "Inter, sans-serif",
                    }}
                  >
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer
        className="relative z-10 px-6 py-6"
        style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2" style={{ color: "#64748b" }}>
            <div
              className="w-7 h-7 rounded-xl flex items-center justify-center"
              style={{
                background: "linear-gradient(135deg, #6366f1, #a855f7)",
              }}
            >
              <Sparkles size={12} color="white" />
            </div>
            <span
              style={{
                fontFamily: "Syne, sans-serif",
                color: "#94a3b8",
                fontWeight: 600,
              }}
            >
              SlideForge AI
            </span>
            <span style={{ color: "#475569" }}>
              © {new Date().getFullYear()}
            </span>
          </div>
          <p
            className="flex items-center gap-1.5"
            style={{ color: "#475569", fontFamily: "Inter, sans-serif" }}
          >
            Built with{" "}
            <Heart size={13} style={{ color: "#a855f7", fill: "#a855f7" }} />{" "}
            using{" "}
            <a
              href={`https://caffeine.ai/?utm_source=Caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(
                typeof window !== "undefined"
                  ? window.location.hostname
                  : "slideforge-ai",
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: "#6366f1", fontWeight: 500 }}
              className="hover:underline"
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
