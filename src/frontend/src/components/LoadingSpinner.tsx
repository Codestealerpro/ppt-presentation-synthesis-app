import type React from "react";

interface LoadingSpinnerProps {
  status?: string;
  progress?: number;
  subStatus?: string;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  status,
  progress,
  subStatus,
}) => {
  return (
    <div className="flex flex-col items-center justify-center gap-6 py-12">
      {/* Dual spinning rings */}
      <div className="relative w-16 h-16">
        <div
          className="absolute inset-0 rounded-full border-4 border-transparent animate-spin"
          style={{ borderTopColor: "#6366f1", borderRightColor: "#a855f7" }}
        />
        <div
          className="absolute inset-2 rounded-full border-4 border-transparent animate-spin"
          style={{
            borderTopColor: "#a855f7",
            borderRightColor: "#6366f1",
            animationDirection: "reverse",
            animationDuration: "0.8s",
          }}
        />
      </div>

      {/* Status text */}
      {status && (
        <div className="text-center">
          <p
            className="text-base font-semibold"
            style={{ color: "#f8fafc", fontFamily: "Inter, sans-serif" }}
          >
            {status}
          </p>
          {subStatus && (
            <p
              className="text-sm mt-1"
              style={{ color: "#94a3b8", fontFamily: "Inter, sans-serif" }}
            >
              {subStatus}
            </p>
          )}
        </div>
      )}

      {/* Progress bar */}
      {progress !== undefined && (
        <div
          className="w-64 h-2 rounded-full overflow-hidden"
          style={{ background: "rgba(255,255,255,0.1)" }}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${Math.min(100, Math.max(0, progress))}%`,
              background: "linear-gradient(90deg, #6366f1, #a855f7)",
            }}
          />
        </div>
      )}

      {/* Pulsing dots */}
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full animate-pulse"
            style={{
              background: "linear-gradient(135deg, #6366f1, #a855f7)",
              animationDelay: `${i * 0.2}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default LoadingSpinner;
