import React from "react";
import type { Slide, SlideTemplate, TemplateFonts } from "../types/slide";

interface SlideRendererProps {
  slide: Slide;
  template: SlideTemplate;
  scale?: number; // 0–1, for thumbnail rendering
}

// Reference dimensions matching 33.867cm × 19.05cm at 96dpi
// Virtual canvas of 960 × 540 (16:9)
const CANVAS_W = 960;
const CANVAS_H = 540;

const SlideRenderer: React.FC<SlideRendererProps> = ({
  slide,
  template,
  scale,
}) => {
  const fonts = template.fonts || {
    title: template.fontTitle || "Inter",
    body: template.fontBody || "Inter",
  };
  const titleAlign = template.titleAlign || "left";

  const colors = {
    background:
      template.colors?.background || template.primaryColor || "#1e3a5f",
    title: template.colors?.title || "#ffffff",
    body: template.colors?.body || "#cccccc",
    accent: template.colors?.accent || template.accentColor || "#c8a951",
    slide: template.colors?.slide || template.backgroundColor || "#ffffff",
    slideTitle:
      template.colors?.slideTitle || template.primaryColor || "#1e3a5f",
    slideBody: template.colors?.slideBody || template.textColor || "#333333",
  };

  if (scale) {
    return (
      <div
        style={{
          width: CANVAS_W * scale,
          height: CANVAS_H * scale,
          overflow: "hidden",
          position: "relative",
        }}
      >
        <div
          style={{
            width: CANVAS_W,
            height: CANVAS_H,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            pointerEvents: "none",
          }}
        >
          <SlideContent
            slide={slide}
            colors={colors}
            fonts={fonts}
            titleAlign={titleAlign}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        paddingBottom: `${(19.05 / 33.867) * 100}%`,
        overflow: "hidden",
      }}
    >
      <div style={{ position: "absolute", inset: 0 }}>
        <ScaledCanvas>
          <SlideContent
            slide={slide}
            colors={colors}
            fonts={fonts}
            titleAlign={titleAlign}
          />
        </ScaledCanvas>
      </div>
    </div>
  );
};

const ScaledCanvas: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState(1);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const parent = el.parentElement;
      if (!parent) return;
      const scaleX = parent.clientWidth / CANVAS_W;
      const scaleY = parent.clientHeight / CANVAS_H;
      setScale(Math.min(scaleX, scaleY));
    };
    update();
    const ro = new ResizeObserver(update);
    if (el.parentElement) ro.observe(el.parentElement);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: CANVAS_W,
          height: CANVAS_H,
          transform: `scale(${scale})`,
          transformOrigin: "center center",
          flexShrink: 0,
        }}
      >
        {children}
      </div>
    </div>
  );
};

interface SlideContentProps {
  slide: Slide;
  colors: {
    background: string;
    title: string;
    body: string;
    accent: string;
    slide: string;
    slideTitle: string;
    slideBody: string;
  };
  fonts: TemplateFonts;
  titleAlign: "left" | "center";
}

const SlideContent: React.FC<SlideContentProps> = ({
  slide,
  colors,
  fonts,
  titleAlign,
}) => {
  if (slide.layout === "title") {
    return (
      <TitleSlide
        slide={slide}
        colors={colors}
        fonts={fonts}
        titleAlign={titleAlign}
      />
    );
  }
  return (
    <ContentSlide
      slide={slide}
      colors={colors}
      fonts={fonts}
      titleAlign={titleAlign}
    />
  );
};

const TitleSlide: React.FC<SlideContentProps> = ({
  slide,
  colors,
  fonts,
  titleAlign,
}) => {
  const hasImage = !!(slide.imageUrl && slide.imageUrl.trim().length > 0);

  const titleStyle: React.CSSProperties = {
    position: "relative",
    fontFamily: `'${fonts.title}', serif`,
    fontSize: 64,
    fontWeight: fonts.titleWeight || 700,
    fontStyle: fonts.titleStyle || "normal",
    letterSpacing: fonts.titleLetterSpacing || "normal",
    textTransform: fonts.titleTextTransform || "none",
    color: colors.title,
    lineHeight: 1.15,
    textAlign: titleAlign,
    margin: 0,
    marginBottom: 24,
    maxWidth: 800,
    zIndex: 1,
    textShadow: hasImage ? "0 2px 8px rgba(0,0,0,0.5)" : "none",
  };

  const subtitleStyle: React.CSSProperties = {
    position: "relative",
    fontFamily: `'${fonts.body}', sans-serif`,
    fontSize: 26,
    fontWeight: fonts.bodyWeight || 400,
    letterSpacing: fonts.bodyLetterSpacing || "normal",
    color: colors.body,
    textAlign: titleAlign,
    margin: 0,
    maxWidth: 700,
    lineHeight: 1.5,
    zIndex: 1,
    textShadow: hasImage ? "0 1px 4px rgba(0,0,0,0.4)" : "none",
  };

  return (
    <div
      style={{
        width: CANVAS_W,
        height: CANVAS_H,
        background: colors.background,
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        alignItems: titleAlign === "center" ? "center" : "flex-start",
        justifyContent: "center",
        padding: "60px 80px",
        fontFamily: `'${fonts.body}', sans-serif`,
      }}
    >
      {hasImage && (
        <img
          src={slide.imageUrl}
          alt=""
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: 0.35,
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(135deg, ${colors.background}ee 0%, ${colors.background}99 50%, ${colors.background}55 100%)`,
        }}
      />

      {titleAlign === "center" ? (
        <div
          style={{
            position: "absolute",
            top: CANVAS_H * 0.08,
            left: "50%",
            transform: "translateX(-50%)",
            width: 80,
            height: 4,
            background: colors.accent,
            borderRadius: 2,
          }}
        />
      ) : (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: CANVAS_H * 0.25,
            width: 6,
            height: CANVAS_H * 0.5,
            background: colors.accent,
          }}
        />
      )}

      <h1 style={titleStyle}>{slide.title}</h1>

      {slide.content && slide.content.length > 0 && (
        <p style={subtitleStyle}>{slide.content[0]}</p>
      )}

      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 6,
          background: colors.accent,
        }}
      />
    </div>
  );
};

const ContentSlide: React.FC<SlideContentProps> = ({
  slide,
  colors,
  fonts,
  titleAlign,
}) => {
  // Prefer diagramImageUrl over stock imageUrl for PDF slides
  const hasDiagram = !!(
    slide.diagramImageUrl && slide.diagramImageUrl.trim().length > 0
  );
  const hasImage =
    !hasDiagram && !!(slide.imageUrl && slide.imageUrl.trim().length > 0);

  return (
    <div
      style={{
        width: CANVAS_W,
        height: CANVAS_H,
        background: colors.slide,
        position: "relative",
        overflow: "hidden",
        fontFamily: `'${fonts.body}', sans-serif`,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 76,
          background: colors.background,
          display: "flex",
          alignItems: "center",
          padding: "0 48px",
        }}
      >
        <h2
          style={{
            fontFamily: `'${fonts.title}', serif`,
            fontSize: 30,
            fontWeight: fonts.titleWeight || 700,
            fontStyle: fonts.titleStyle || "normal",
            letterSpacing: fonts.titleLetterSpacing || "normal",
            textTransform: fonts.titleTextTransform || "none",
            color: colors.title,
            margin: 0,
            textAlign: titleAlign,
            width: "100%",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {slide.title}
        </h2>
      </div>

      <div
        style={{
          position: "absolute",
          top: 76,
          left: 0,
          right: 0,
          height: 4,
          background: colors.accent,
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 80,
          left: 0,
          right: 0,
          bottom: 0,
          display: hasDiagram ? "block" : "flex",
        }}
      >
        {hasDiagram ? (
          <>
            {/* Top: text content ~55% */}
            <div
              style={{
                height: "55%",
                padding: "16px 48px 8px 48px",
                overflow: "hidden",
              }}
            >
              <SlideBodyContent
                slide={slide}
                colors={colors}
                fonts={fonts}
                titleAlign={titleAlign}
              />
            </div>
            {/* Separator */}
            <div
              style={{
                margin: "0 48px",
                height: 1,
                background: "rgba(255,255,255,0.12)",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <span
                style={{
                  background: colors.accent,
                  color: "#fff",
                  fontSize: 9,
                  fontWeight: 600,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  padding: "2px 8px",
                  borderRadius: 4,
                  whiteSpace: "nowrap",
                  position: "relative",
                  top: -1,
                }}
              >
                Diagram
              </span>
            </div>
            {/* Bottom: diagram ~43% */}
            <div
              style={{
                height: "43%",
                padding: "6px 48px 12px 48px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <img
                src={slide.diagramImageUrl}
                alt="Diagram"
                style={{
                  maxWidth: "100%",
                  maxHeight: "100%",
                  objectFit: "contain",
                  borderRadius: 6,
                  boxShadow: "0 2px 12px rgba(0,0,0,0.18)",
                }}
              />
            </div>
          </>
        ) : (
          <>
            <div
              style={{
                flex: hasImage ? "0 0 58%" : "1",
                padding: "28px 48px 28px 48px",
                overflow: "hidden",
              }}
            >
              <SlideBodyContent
                slide={slide}
                colors={colors}
                fonts={fonts}
                titleAlign={titleAlign}
              />
            </div>

            {hasImage && (
              <div
                style={{
                  flex: "0 0 42%",
                  padding: "20px 32px 20px 0",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <img
                  src={slide.imageUrl}
                  alt=""
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    borderRadius: 8,
                    boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
                  }}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const SlideBodyContent: React.FC<SlideContentProps> = ({
  slide,
  colors,
  fonts,
}) => {
  const bulletStyle: React.CSSProperties = {
    fontSize: 18,
    color: colors.slideBody,
    fontFamily: `'${fonts.body}', sans-serif`,
    fontWeight: fonts.bodyWeight || 400,
    letterSpacing: fonts.bodyLetterSpacing || "normal",
    lineHeight: 1.6,
    marginBottom: 10,
    paddingLeft: 20,
    position: "relative",
  };

  if (slide.layout === "bullets" || slide.layout === "content") {
    return (
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {(slide.content || []).map((item, i) => (
          <li key={`b-${i}-${item.slice(0, 12)}`} style={bulletStyle}>
            <span
              style={{
                position: "absolute",
                left: 0,
                color: colors.accent,
                fontWeight: 700,
              }}
            >
              ›
            </span>
            {item}
          </li>
        ))}
      </ul>
    );
  }

  if (slide.layout === "two-column") {
    const half = Math.ceil((slide.content?.length || 0) / 2);
    const left = slide.leftColumn || slide.content?.slice(0, half) || [];
    const right = slide.rightColumn || slide.content?.slice(half) || [];
    return (
      <div style={{ display: "flex", gap: 24, height: "100%" }}>
        <ul style={{ flex: 1, listStyle: "none", margin: 0, padding: 0 }}>
          {left.map((item, i) => (
            <li
              key={`l-${i}-${item.slice(0, 12)}`}
              style={{ ...bulletStyle, fontSize: 16 }}
            >
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  color: colors.accent,
                  fontWeight: 700,
                }}
              >
                ›
              </span>
              {item}
            </li>
          ))}
        </ul>
        <div style={{ width: 1, background: colors.accent, opacity: 0.3 }} />
        <ul style={{ flex: 1, listStyle: "none", margin: 0, padding: 0 }}>
          {right.map((item, i) => (
            <li
              key={`r-${i}-${item.slice(0, 12)}`}
              style={{ ...bulletStyle, fontSize: 16 }}
            >
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  color: colors.accent,
                  fontWeight: 700,
                }}
              >
                ›
              </span>
              {item}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (slide.layout === "quote") {
    const quoteText = slide.quote || slide.content?.[0] || "";
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          height: "100%",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: 72,
            color: colors.accent,
            lineHeight: 0.8,
            marginBottom: 16,
            fontFamily: `'${fonts.title}', serif`,
          }}
        >
          "
        </div>
        <p
          style={{
            fontSize: 22,
            fontStyle: "italic",
            color: colors.slideTitle,
            fontFamily: `'${fonts.title}', serif`,
            fontWeight: fonts.titleWeight || 700,
            lineHeight: 1.5,
            margin: 0,
            marginBottom: 20,
          }}
        >
          {quoteText}
        </p>
        {slide.author && (
          <p
            style={{
              fontSize: 16,
              color: colors.slideBody,
              fontFamily: `'${fonts.body}', sans-serif`,
              margin: 0,
            }}
          >
            — {slide.author}
          </p>
        )}
      </div>
    );
  }

  if (slide.layout === "numbered-steps") {
    const steps = slide.steps || slide.content || [];
    return (
      <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {steps.map((step, i) => (
          <li
            key={`step-${i}-${step.slice(0, 12)}`}
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 14,
              marginBottom: 14,
            }}
          >
            <span
              style={{
                flexShrink: 0,
                width: 28,
                height: 28,
                borderRadius: "50%",
                background: colors.accent,
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 14,
                fontWeight: 700,
                fontFamily: `'${fonts.body}', sans-serif`,
              }}
            >
              {i + 1}
            </span>
            <span
              style={{
                fontSize: 17,
                color: colors.slideBody,
                fontFamily: `'${fonts.body}', sans-serif`,
                fontWeight: fonts.bodyWeight || 400,
                lineHeight: 1.5,
              }}
            >
              {step}
            </span>
          </li>
        ))}
      </ol>
    );
  }

  if (slide.layout === "pros-cons") {
    return (
      <div style={{ display: "flex", gap: 24, height: "100%" }}>
        <div style={{ flex: 1 }}>
          <div
            style={{
              fontSize: 18,
              fontWeight: 700,
              color: "#22c55e",
              fontFamily: `'${fonts.title}', serif`,
              marginBottom: 12,
            }}
          >
            ✓ Pros
          </div>
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {(slide.pros || []).map((p, i) => (
              <li
                key={`pro-${i}-${p.slice(0, 12)}`}
                style={{
                  ...bulletStyle,
                  fontSize: 15,
                  color: colors.slideBody,
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    left: 0,
                    color: "#22c55e",
                    fontWeight: 700,
                  }}
                >
                  +
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div style={{ width: 1, background: colors.accent, opacity: 0.3 }} />
        <div style={{ flex: 1 }}>
          <div
            style={{
              fontSize: 18,
              fontWeight: 700,
              color: "#ef4444",
              fontFamily: `'${fonts.title}', serif`,
              marginBottom: 12,
            }}
          >
            ✗ Cons
          </div>
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {(slide.cons || []).map((c, i) => (
              <li
                key={`con-${i}-${c.slice(0, 12)}`}
                style={{
                  ...bulletStyle,
                  fontSize: 15,
                  color: colors.slideBody,
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    left: 0,
                    color: "#ef4444",
                    fontWeight: 700,
                  }}
                >
                  −
                </span>
                {c}
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  if (slide.layout === "key-takeaways") {
    const takeaways = slide.takeaways || slide.content || [];
    return (
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {takeaways.map((item, i) => (
          <li
            key={`kt-${i}-${item.slice(0, 12)}`}
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 12,
              marginBottom: 14,
            }}
          >
            <span style={{ flexShrink: 0, fontSize: 18, color: colors.accent }}>
              ★
            </span>
            <span
              style={{
                fontSize: 18,
                color: colors.slideBody,
                fontFamily: `'${fonts.body}', sans-serif`,
                fontWeight: fonts.bodyWeight || 400,
                lineHeight: 1.5,
              }}
            >
              {item}
            </span>
          </li>
        ))}
      </ul>
    );
  }

  if (slide.layout === "quote-stat") {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          height: "100%",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: 80,
            fontWeight: fonts.titleWeight || 800,
            color: colors.accent,
            fontFamily: `'${fonts.title}', serif`,
            letterSpacing: fonts.titleLetterSpacing || "normal",
            lineHeight: 1,
          }}
        >
          {slide.stat || ""}
        </div>
        <div
          style={{
            fontSize: 20,
            color: colors.slideBody,
            fontFamily: `'${fonts.body}', sans-serif`,
            fontWeight: fonts.bodyWeight || 400,
            marginTop: 12,
          }}
        >
          {slide.statLabel || ""}
        </div>
        {slide.content && slide.content.length > 0 && (
          <p
            style={{
              fontSize: 16,
              color: colors.slideBody,
              fontFamily: `'${fonts.body}', sans-serif`,
              marginTop: 20,
              maxWidth: 500,
              lineHeight: 1.5,
            }}
          >
            {slide.content[0]}
          </p>
        )}
      </div>
    );
  }

  if (slide.layout === "chart" && slide.chartData) {
    return (
      <ChartView
        chartData={slide.chartData}
        colors={colors}
        bodyFont={`'${fonts.body}', sans-serif`}
      />
    );
  }

  if (slide.layout === "table" && slide.tableData) {
    return (
      <TableView
        tableData={slide.tableData}
        colors={colors}
        bodyFont={`'${fonts.body}', sans-serif`}
        titleFont={`'${fonts.title}', serif`}
      />
    );
  }

  // Default: bullets
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {(slide.content || []).map((item, i) => (
        <li key={`d-${i}-${item.slice(0, 12)}`} style={bulletStyle}>
          <span
            style={{
              position: "absolute",
              left: 0,
              color: colors.accent,
              fontWeight: 700,
            }}
          >
            ›
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
};

// ── Chart ──────────────────────────────────────────────────────────────────────
interface ChartViewProps {
  chartData: NonNullable<Slide["chartData"]>;
  colors: { accent: string; slideBody: string; slideTitle: string };
  bodyFont: string;
}

const ChartView: React.FC<ChartViewProps> = ({
  chartData,
  colors,
  bodyFont,
}) => {
  const maxVal = Math.max(...chartData.data.map((d) => d.value), 1);
  const barColors = [
    colors.accent,
    "#60a5fa",
    "#34d399",
    "#f472b6",
    "#fb923c",
    "#a78bfa",
  ];

  if (chartData.type === "bar") {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          gap: 8,
        }}
      >
        {chartData.title && (
          <div
            style={{
              fontSize: 16,
              fontWeight: 600,
              color: colors.slideTitle,
              fontFamily: bodyFont,
              marginBottom: 4,
            }}
          >
            {chartData.title}
          </div>
        )}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-around",
          }}
        >
          {chartData.data.map((d, i) => (
            <div
              key={`bar-${i}-${d.label}`}
              style={{ display: "flex", alignItems: "center", gap: 10 }}
            >
              <div
                style={{
                  width: 90,
                  fontSize: 13,
                  color: colors.slideBody,
                  fontFamily: bodyFont,
                  textAlign: "right",
                  flexShrink: 0,
                }}
              >
                {d.label}
              </div>
              <div
                style={{
                  flex: 1,
                  background: "rgba(0,0,0,0.08)",
                  borderRadius: 4,
                  height: 22,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${(d.value / maxVal) * 100}%`,
                    height: "100%",
                    background: d.color || barColors[i % barColors.length],
                    borderRadius: 4,
                    transition: "width 0.3s",
                  }}
                />
              </div>
              <div
                style={{
                  width: 40,
                  fontSize: 13,
                  color: colors.slideBody,
                  fontFamily: bodyFont,
                  flexShrink: 0,
                }}
              >
                {d.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (chartData.type === "pie") {
    const total = chartData.data.reduce((s, d) => s + d.value, 0);
    let cumAngle = -Math.PI / 2;
    const cx = 100;
    const cy = 100;
    const r = 90;
    const paths = chartData.data.map((d, i) => {
      const angle = (d.value / total) * 2 * Math.PI;
      const x1 = cx + r * Math.cos(cumAngle);
      const y1 = cy + r * Math.sin(cumAngle);
      cumAngle += angle;
      const x2 = cx + r * Math.cos(cumAngle);
      const y2 = cy + r * Math.sin(cumAngle);
      const large = angle > Math.PI ? 1 : 0;
      return {
        d: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`,
        color: d.color || barColors[i % barColors.length],
        label: d.label,
        value: d.value,
      };
    });

    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 20,
          height: "100%",
        }}
      >
        <svg
          width={200}
          height={200}
          viewBox="0 0 200 200"
          role="img"
          aria-label={chartData.title || "Pie chart"}
        >
          <title>{chartData.title || "Pie chart"}</title>
          {paths.map((p, i) => (
            <path
              key={`pie-${i}-${p.label}`}
              d={p.d}
              fill={p.color}
              stroke="#fff"
              strokeWidth={1}
            />
          ))}
        </svg>
        <div style={{ flex: 1 }}>
          {paths.map((p, i) => (
            <div
              key={`legend-${i}-${p.label}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 6,
              }}
            >
              <div
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 2,
                  background: p.color,
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontSize: 13,
                  color: colors.slideBody,
                  fontFamily: bodyFont,
                }}
              >
                {p.label}: {p.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
      }}
    >
      <span
        style={{ color: colors.slideBody, fontFamily: bodyFont, fontSize: 14 }}
      >
        Chart: {chartData.title}
      </span>
    </div>
  );
};

// ── Table ──────────────────────────────────────────────────────────────────────
interface TableViewProps {
  tableData: NonNullable<Slide["tableData"]>;
  colors: {
    accent: string;
    slideBody: string;
    slideTitle: string;
    background: string;
    title: string;
  };
  bodyFont: string;
  titleFont: string;
}

const TableView: React.FC<TableViewProps> = ({
  tableData,
  colors,
  bodyFont,
  titleFont,
}) => {
  return (
    <div style={{ overflowX: "auto", height: "100%" }}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontFamily: bodyFont,
          fontSize: 14,
        }}
      >
        <thead>
          <tr>
            {tableData.headers.map((h, i) => (
              <th
                key={`th-${i}-${h}`}
                style={{
                  background: colors.background,
                  color: colors.title,
                  fontFamily: titleFont,
                  fontWeight: 700,
                  padding: "8px 12px",
                  textAlign: "left",
                  borderBottom: `2px solid ${colors.accent}`,
                  fontSize: 15,
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tableData.rows.map((row, ri) => (
            <tr
              key={row.slice(0, 3).join("|").slice(0, 30) || String(ri)}
              style={{
                background: ri % 2 === 0 ? "transparent" : "rgba(0,0,0,0.04)",
              }}
            >
              {row.map((cell, ci) => (
                <td
                  key={String(cell).slice(0, 15) + String(ci)}
                  style={{
                    padding: "7px 12px",
                    color: colors.slideBody,
                    borderBottom: "1px solid rgba(0,0,0,0.08)",
                    fontSize: 14,
                  }}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default SlideRenderer;
