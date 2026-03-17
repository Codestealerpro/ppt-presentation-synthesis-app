export type SlideLayout =
  | "title"
  | "content"
  | "bullets"
  | "image"
  | "two-column"
  | "quote"
  | "chart"
  | "table"
  | "numbered-steps"
  | "quote-stat"
  | "pros-cons"
  | "key-takeaways";

export interface ChartDataPoint {
  label: string;
  value: number;
  color?: string;
}

export interface ChartData {
  type: "bar" | "pie" | "line";
  data: ChartDataPoint[];
  title?: string;
}

export interface TableData {
  headers: string[];
  rows: string[][];
}

export interface Slide {
  id: string;
  title: string;
  content: string[];
  layout: SlideLayout;
  imageUrl?: string;
  imageQuery?: string;
  speakerNotes?: string;
  chartData?: ChartData;
  tableData?: TableData;
  // For two-column layout
  leftColumn?: string[];
  rightColumn?: string[];
  // For quote layout
  quote?: string;
  author?: string;
  // For pros-cons layout
  pros?: string[];
  cons?: string[];
  // For numbered steps
  steps?: string[];
  // For key takeaways
  takeaways?: string[];
  // For quote-stat
  stat?: string;
  statLabel?: string;
  // Flag for image eligibility
  needsImage?: boolean;
  // Diagram extracted from PDF page (base64 data URL)
  diagramImageUrl?: string;
}

export interface TemplateFonts {
  title: string;
  body: string;
  titleWeight?: number;
  bodyWeight?: number;
  titleLetterSpacing?: string;
  bodyLetterSpacing?: string;
  titleTextTransform?: "none" | "uppercase" | "lowercase" | "capitalize";
  titleStyle?: "normal" | "italic";
}

export interface SlideTemplate {
  id: string;
  name: string;
  description: string;
  // Flat color properties (legacy)
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  accentColor: string;
  fontTitle: string;
  fontBody: string;
  // Nested objects for new renderer/exporter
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
  titleAlign?: "left" | "center";
  spacing?: "compact" | "comfortable" | "spacious";
}

export interface Presentation {
  id: string;
  title: string;
  slides: Slide[];
  template: SlideTemplate;
  createdAt: Date;
  updatedAt: Date;
}
