import type React from "react";

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  gradientClass?: string;
  glowClass?: string;
  onClick?: () => void;
  ctaLabel?: string;
}

const FeatureCard: React.FC<FeatureCardProps> = ({
  icon,
  title,
  description,
  onClick,
  ctaLabel,
}) => {
  return (
    <div
      className="relative rounded-2xl p-6 flex flex-col gap-4 transition-all hover:scale-[1.02] cursor-pointer group"
      style={{
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.1)",
        backdropFilter: "blur(12px)",
      }}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onClick?.();
      }}
    >
      {/* Icon */}
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center"
        style={{
          background:
            "linear-gradient(135deg, rgba(99,102,241,0.3), rgba(168,85,247,0.3))",
          border: "1px solid rgba(99,102,241,0.3)",
        }}
      >
        {icon}
      </div>

      {/* Content */}
      <div>
        <h3
          className="text-lg font-bold mb-2"
          style={{ fontFamily: "Syne, sans-serif", color: "#f8fafc" }}
        >
          {title}
        </h3>
        <p
          className="text-sm leading-relaxed"
          style={{ color: "#94a3b8", fontFamily: "Inter, sans-serif" }}
        >
          {description}
        </p>
      </div>

      {/* CTA */}
      {ctaLabel && (
        <button
          type="button"
          className="mt-auto px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all group-hover:shadow-lg"
          style={{
            background: "linear-gradient(135deg, #6366f1, #a855f7)",
            boxShadow: "0 4px 15px rgba(99,102,241,0.3)",
          }}
          onClick={onClick}
        >
          {ctaLabel}
        </button>
      )}
    </div>
  );
};

export default FeatureCard;
