import type React from "react";
import { templates as defaultTemplates } from "../config/templates";
import type { SlideTemplate } from "../types/slide";

interface TemplateSelectorProps {
  templates?: SlideTemplate[];
  selectedTemplate?: SlideTemplate;
  onSelect?: (template: SlideTemplate) => void;
}

const TemplateSelector: React.FC<TemplateSelectorProps> = ({
  templates,
  selectedTemplate,
  onSelect,
}) => {
  const templateList = templates || defaultTemplates;
  const selectedId = selectedTemplate?.id;
  const handleSelect = onSelect || (() => {});

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {templateList.map((template) => {
        const isSelected = selectedId === template.id;
        const accentColor =
          template.colors?.accent || template.accentColor || "#6366f1";
        const bgColor =
          template.colors?.background || template.primaryColor || "#1e3a5f";
        const titleColor = template.colors?.title || "#ffffff";
        const bodyColor = template.colors?.body || "#cccccc";
        const fonts = template.fonts;
        const titleFont = fonts?.title || template.fontTitle || "Inter";
        const bodyFont = fonts?.body || template.fontBody || "Inter";
        const titleWeight = fonts?.titleWeight || 700;
        const bodyWeight = fonts?.bodyWeight || 400;
        const titleLetterSpacing = fonts?.titleLetterSpacing || "normal";
        const titleTextTransform = fonts?.titleTextTransform || "none";
        const titleStyle = fonts?.titleStyle || "normal";

        return (
          <button
            type="button"
            key={template.id}
            onClick={() => handleSelect(template)}
            className="relative rounded-xl overflow-hidden transition-all hover:scale-105"
            style={{
              outline: isSelected
                ? `2px solid ${accentColor}`
                : "2px solid transparent",
              outlineOffset: 2,
            }}
          >
            {/* Preview swatch */}
            <div
              className="h-20 w-full flex items-center justify-center"
              style={{ backgroundColor: bgColor }}
            >
              <div className="text-center px-2 w-full">
                {/* Heading sample */}
                <div
                  style={{
                    color: titleColor,
                    fontFamily: `'${titleFont}', serif`,
                    fontWeight: titleWeight,
                    fontStyle: titleStyle,
                    letterSpacing: titleLetterSpacing,
                    textTransform:
                      titleTextTransform as React.CSSProperties["textTransform"],
                    fontSize: 11,
                    lineHeight: 1.3,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    paddingLeft: 8,
                    paddingRight: 8,
                  }}
                >
                  {template.name}
                </div>
                {/* Body sample */}
                <div
                  style={{
                    color: bodyColor,
                    fontFamily: `'${bodyFont}', sans-serif`,
                    fontWeight: bodyWeight,
                    fontSize: 9,
                    marginTop: 3,
                    lineHeight: 1.4,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    paddingLeft: 8,
                    paddingRight: 8,
                    opacity: 0.85,
                  }}
                >
                  {titleFont} / {bodyFont}
                </div>
                {/* Accent bar */}
                <div
                  className="mt-2 h-0.5 w-8 mx-auto rounded"
                  style={{ backgroundColor: accentColor }}
                />
              </div>
            </div>
            {/* Label */}
            <div
              className="py-1.5 text-center text-xs font-semibold"
              style={{
                background: "rgba(255,255,255,0.05)",
                color: isSelected ? accentColor : "#94a3b8",
                fontFamily: "Inter, sans-serif",
              }}
            >
              {template.name}
            </div>
            {/* Selected indicator overlay */}
            {isSelected && (
              <div
                className="absolute inset-0 rounded-xl pointer-events-none"
                style={{ boxShadow: `inset 0 0 0 2px ${accentColor}` }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
};

export default TemplateSelector;
