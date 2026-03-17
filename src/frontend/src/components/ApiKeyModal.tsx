import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle, Eye, EyeOff, Image, Key, X, Zap } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ isOpen, onClose }) => {
  const [groqKey, setGroqKey] = useState("");
  const [unsplashKey, setUnsplashKey] = useState("");
  const [showGroqKey, setShowGroqKey] = useState(false);
  const [showUnsplashKey, setShowUnsplashKey] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setGroqKey(localStorage.getItem("groq_api_key") || "");
      setUnsplashKey(localStorage.getItem("unsplash_api_key") || "");
      setSaved(false);
    }
  }, [isOpen]);

  const handleSave = () => {
    if (groqKey.trim()) {
      localStorage.setItem("groq_api_key", groqKey.trim());
    } else {
      localStorage.removeItem("groq_api_key");
    }

    if (unsplashKey.trim()) {
      localStorage.setItem("unsplash_api_key", unsplashKey.trim());
    } else {
      localStorage.removeItem("unsplash_api_key");
    }

    setSaved(true);
    setTimeout(() => {
      onClose();
      setSaved(false);
    }, 1000);
  };

  const handleClearGroq = () => {
    setGroqKey("");
    localStorage.removeItem("groq_api_key");
  };

  const handleClearUnsplash = () => {
    setUnsplashKey("");
    localStorage.removeItem("unsplash_api_key");
  };

  const hasGroqKey = !!groqKey.trim();
  const hasUnsplashKey = !!unsplashKey.trim();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-white/10 backdrop-blur-2xl border border-white/20 rounded-3xl shadow-2xl text-white">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center shadow-lg">
              <Key className="w-5 h-5 text-white" />
            </div>
            <DialogTitle className="text-xl font-bold text-white">
              API Configuration
            </DialogTitle>
          </div>
          <DialogDescription className="text-white/60 text-sm">
            Configure your API keys to enable AI slide generation and Unsplash
            images.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* Groq API Key */}
          <div className="space-y-2">
            <Label className="text-white/80 text-sm font-semibold flex items-center gap-2">
              <Zap className="w-4 h-4 text-violet-400" />
              Groq API Key
              <span className="text-xs text-red-400 font-normal">
                (required for AI)
              </span>
              {hasGroqKey && (
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400 ml-auto" />
              )}
            </Label>
            <div className="relative">
              <Input
                type={showGroqKey ? "text" : "password"}
                value={groqKey}
                onChange={(e) => setGroqKey(e.target.value)}
                placeholder="gsk_..."
                className="bg-white/10 border-white/20 text-white placeholder:text-white/30 rounded-xl pr-20 focus:border-violet-400 focus:ring-violet-400/20"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {groqKey && (
                  <button
                    type="button"
                    onClick={handleClearGroq}
                    className="text-white/30 hover:text-white/70 transition-colors p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowGroqKey(!showGroqKey)}
                  className="text-white/40 hover:text-white/80 transition-colors p-1"
                >
                  {showGroqKey ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
            <p className="text-xs text-white/40">
              Get your free key at{" "}
              <a
                href="https://console.groq.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-violet-400 hover:text-violet-300 underline"
              >
                console.groq.com
              </a>
            </p>
          </div>

          {/* Divider */}
          <div className="border-t border-white/10" />

          {/* Unsplash API Key */}
          <div className="space-y-2">
            <Label className="text-white/80 text-sm font-semibold flex items-center gap-2">
              <Image className="w-4 h-4 text-teal-400" />
              Unsplash API Key
              <span className="text-xs text-white/40 font-normal">
                (optional — uses built-in)
              </span>
              {hasUnsplashKey && (
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400 ml-auto" />
              )}
            </Label>
            <div className="relative">
              <Input
                type={showUnsplashKey ? "text" : "password"}
                value={unsplashKey}
                onChange={(e) => setUnsplashKey(e.target.value)}
                placeholder="Your Unsplash Access Key..."
                className="bg-white/10 border-white/20 text-white placeholder:text-white/30 rounded-xl pr-20 focus:border-teal-400 focus:ring-teal-400/20"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {unsplashKey && (
                  <button
                    type="button"
                    onClick={handleClearUnsplash}
                    className="text-white/30 hover:text-white/70 transition-colors p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowUnsplashKey(!showUnsplashKey)}
                  className="text-white/40 hover:text-white/80 transition-colors p-1"
                >
                  {showUnsplashKey ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
            <p className="text-xs text-white/40">
              Get your free key at{" "}
              <a
                href="https://unsplash.com/developers"
                target="_blank"
                rel="noopener noreferrer"
                className="text-teal-400 hover:text-teal-300 underline"
              >
                unsplash.com/developers
              </a>{" "}
              · A built-in key is used if left empty.
            </p>
          </div>

          {/* Info box */}
          <div className="rounded-2xl bg-gradient-to-br from-teal-500/10 to-violet-500/10 border border-teal-400/20 p-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-teal-500/30 to-violet-500/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Image className="w-4 h-4 text-teal-300" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white/90 mb-1">
                  Relevant images on every slide
                </p>
                <p className="text-xs text-white/50 leading-relaxed">
                  Each generated slide automatically gets a relevant Unsplash
                  photo based on its content. Add your own Unsplash key for
                  higher rate limits.
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <Button
              variant="ghost"
              onClick={onClose}
              className="flex-1 text-white/60 hover:text-white hover:bg-white/10 rounded-xl border border-white/10"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              className="flex-1 bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 text-white rounded-xl font-semibold border-0"
            >
              {saved ? (
                <span className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" /> Saved!
                </span>
              ) : (
                "Save Keys"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ApiKeyModal;
