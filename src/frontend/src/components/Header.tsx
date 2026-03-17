import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle, Key, Sparkles } from "lucide-react";
import type React from "react";

interface HeaderProps {
  onOpenApiKeys: () => void;
}

const Header: React.FC<HeaderProps> = ({ onOpenApiKeys }) => {
  const hasGroqKey = !!localStorage.getItem("groq_api_key");
  const hasUnsplashKey = !!localStorage.getItem("unsplash_api_key");
  const bothConfigured = hasGroqKey && hasUnsplashKey;
  const partiallyConfigured = hasGroqKey && !hasUnsplashKey;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-white/5 backdrop-blur-2xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo / Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center shadow-lg shadow-violet-500/30">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-base font-bold text-white tracking-tight">
                SlideForge
              </span>
              <span className="text-xs text-violet-300 font-medium -mt-0.5">
                AI
              </span>
            </div>
          </div>

          {/* API Keys Button */}
          <Button
            variant="ghost"
            onClick={onOpenApiKeys}
            className="flex items-center gap-2 text-white/70 hover:text-white hover:bg-white/10 rounded-xl px-4 py-2 transition-all border border-white/10 hover:border-white/20"
          >
            {bothConfigured ? (
              <CheckCircle className="w-4 h-4 text-emerald-400" />
            ) : partiallyConfigured ? (
              <AlertCircle className="w-4 h-4 text-amber-400" />
            ) : (
              <Key className="w-4 h-4 text-violet-400" />
            )}
            <span className="text-sm font-medium">
              {bothConfigured
                ? "Keys Configured"
                : partiallyConfigured
                  ? "Add Unsplash Key"
                  : hasGroqKey
                    ? "API Key Set"
                    : "Add API Keys"}
            </span>
          </Button>
        </div>
      </div>
    </header>
  );
};

export default Header;
