const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.3-70b-versatile";

export function getGroqApiKey(): string | null {
  return localStorage.getItem("groq_api_key");
}

export function setGroqApiKey(key: string): void {
  localStorage.setItem("groq_api_key", key);
}

async function callGroq(
  systemPrompt: string,
  userMessage: string,
  apiKey: string,
  temperature = 0.7,
): Promise<string> {
  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
      temperature,
      max_tokens: 4096,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Groq API error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || "";
}

export async function correctOCRText(
  rawText: string,
  apiKey: string,
): Promise<string> {
  const systemPrompt = `You are an expert OCR text correction and content extraction assistant.

Your task has TWO parts:

PART 1 — Fix ALL errors aggressively:
- Correct every spelling mistake, even minor ones
- Fix grammatical errors and awkward sentence structures
- Reconstruct fragmented or broken sentences into proper English
- Fix broken words (e.g. "kn owledge" → "knowledge"), merge split words, add missing spaces
- Correct punctuation errors
- Fix capitalization issues
- Reconstruct run-on sentences where OCR merged lines incorrectly

PART 2 — Identify and highlight important content:
- Identify key topics, main concepts, definitions, formulas, and important facts
- Mark headings and section titles clearly (prefix with "## ")
- Ensure all important topics are preserved and clearly expressed
- If a concept is unclear due to OCR errors, reconstruct it to make sense in context
- Preserve ALL formulas, equations, and technical terms exactly

RULES:
- Return clean, readable paragraphs and bullet points
- Do NOT remove any content
- Do NOT summarize — keep all information
- The output should read like clean, well-written notes`;

  const userMessage = `Correct all spelling, grammar, and OCR errors in the following text. Mark headings with "## ". Ensure all important topics are clear and readable:

${rawText}`;

  try {
    const corrected = await callGroq(systemPrompt, userMessage, apiKey, 0.2);
    return corrected.trim() || rawText;
  } catch (error) {
    console.warn("OCR correction failed, using raw text:", error);
    return rawText;
  }
}

export async function generateSlidesFromTopic(
  topic: string,
  audience: string,
  tone: string,
  targetSlideCount: number,
  apiKey?: string,
): Promise<import("../types/slide").Slide[]> {
  const key = apiKey || getGroqApiKey();
  if (!key) {
    throw new Error(
      "Groq API key is required. Please configure it in settings.",
    );
  }

  const systemPrompt = `You are an expert presentation designer. Generate a professional, educational presentation in JSON format.

CRITICAL REQUIREMENTS:
1. Return ONLY valid JSON, no markdown, no explanation
2. Generate approximately ${targetSlideCount} slides (adapt based on content depth)
3. ALWAYS include a title slide as the FIRST slide (layout: "title")
4. ALWAYS include an introduction slide as the SECOND slide (layout: "bullets")
5. Include at least 2 key point slides in the middle (layout: "bullets" or "numbered-steps")
6. ALWAYS include a conclusion/thank-you slide as the LAST slide (layout: "key-takeaways")
7. Each content slide MUST have 4-6 meaningful, substantive bullet points
8. Do NOT over-summarize - maintain educational depth
9. imageQuery MUST be a CONCRETE, SPECIFIC Unsplash search phrase for the slide content (see rules below)
10. Maintain logical flow across slides

imageQuery rules (CRITICAL for image accuracy):
- Must be 3-6 words, highly specific to the slide content
- Use compound descriptors with hyphens: "machine-learning neural-network algorithm"
- For tech topics: include "technology", "digital", "computer", "code", "network"
- For business: include "office", "meeting", "chart", "strategy", "corporate"
- For science: include "laboratory", "research", "science", "experiment"
- NEVER use vague words like "concept", "abstract", "background", "modern", "idea"
- NEVER use just the slide title as the imageQuery
- Example GOOD queries: "blockchain distributed-ledger crypto network", "neural-network deep-learning visualization computer", "cybersecurity-hacker data-protection encryption", "machine-learning algorithm data-science technology"
- Example BAD queries: "blockchain", "introduction", "overview", "modern technology", "concept"

JSON Schema:
{
  "slides": [
    {
      "title": "string",
      "content": ["string", "string", "string", "string"],
      "layout": "title" | "bullets" | "content" | "two-column" | "quote" | "numbered-steps" | "key-takeaways",
      "imageQuery": "string"
    }
  ]
}

Layout guidelines:
- "title": First slide, large title, subtitle as first content item
- "bullets": Standard content slide with bullet points
- "content": Paragraph-style content
- "two-column": Side-by-side comparison
- "quote": Featured quote or statistic
- "numbered-steps": Step-by-step process
- "key-takeaways": Final slide with key points`;

  const userMessage = `Create a presentation about: "${topic}"
Target audience: ${audience || "general audience"}
Tone: ${tone || "professional"}
Target slide count: ${targetSlideCount} slides (use as guideline, adapt to content depth)

Structure MUST include:
1. Title slide
2. Introduction slide
3. At least 2 key point slides
4. Conclusion slide

Generate comprehensive, educational slides with substantive content.`;

  const response = await callGroq(systemPrompt, userMessage, key, 0.7);
  return parseSlideJSON(response, false);
}

export async function generateSlidesFromOCR(
  correctedText: string,
  targetSlideCount: number,
  apiKey: string,
): Promise<import("../types/slide").Slide[]> {
  const systemPrompt = `You are a strict document-to-presentation converter. Your ONLY job is to organize extracted text into slides.

ABSOLUTE RULES — NEVER BREAK THESE:
1. Return ONLY valid JSON, no markdown, no explanation, no code fences
2. DO NOT generate any new content whatsoever
3. DO NOT summarize, paraphrase, or rewrite any text
4. DO NOT add explanations, examples, or context that is not in the source text
5. USE ONLY the exact words and phrases from the extracted text
6. Your only allowed actions: fix obvious OCR typos (e.g. "teh" → "the", broken characters), detect headings/section breaks, and divide text into slides
7. Bullet points MUST be verbatim excerpts from the source text — copy them word for word
8. Slide titles MUST come from headings detected in the source text, or be a short phrase taken directly from the content
9. ALWAYS include a title slide as the FIRST slide (layout: "title") — infer the document title from the content
10. ALWAYS include a summary slide as the LAST slide (layout: "key-takeaways") — use only phrases from the source text

CONTENT RULES:
- Each slide: 3-6 bullet points, all verbatim from source
- Split content based on: detected headings, topic changes, page breaks
- Preserve ALL content — do not skip or condense any section
- Formulas: copy exactly as they appear using Unicode (E = mc², H₂O, etc.)
- Tables: use pipe delimiters (|) to preserve structure
- Diagrams: create a dedicated slide with arrow notation (→) showing the flow/structure as described in the text

JSON Schema:
{
  "slides": [
    {
      "title": "string (from source text)",
      "content": ["verbatim excerpt 1", "verbatim excerpt 2", "verbatim excerpt 3"],
      "layout": "title" | "bullets" | "content" | "two-column" | "quote" | "numbered-steps" | "key-takeaways"
    }
  ]
}`;

  const userMessage = `Use ONLY the exact words from the source. Do not generate any new content. Fix OCR errors only.

Convert the following document text into approximately ${targetSlideCount} slides:\n\n${correctedText}`;

  const response = await callGroq(systemPrompt, userMessage, apiKey, 0.1);
  return parseSlideJSON(response, true);
}

/**
 * Generate slides from OCR-extracted PDF text using Groq AI.
 * Faithfully extracts ALL content — text, formulas (plain Unicode), tables,
 * and diagrams (dedicated text-flow slides). No stock images are included.
 *
 * If diagramPages is supplied, cropped diagram images are attached to the
 * slides that correspond to those pages (by proportional position mapping).
 */
export async function generateSlidesFromOCRText(
  extractedText: string,
  fileName: string,
  apiKey?: string,
  diagramPages?: import("../services/pdfService").ExtractedPageWithDiagram[],
): Promise<import("../types/slide").Slide[]> {
  const key = apiKey || getGroqApiKey();
  if (!key) {
    throw new Error(
      "Groq API key is required. Please configure it in settings.",
    );
  }

  // Estimate slide count based on text length
  const estimatedSlides = Math.min(
    20,
    Math.max(5, Math.floor(extractedText.length / 300)),
  );

  const systemPrompt = `You are an intelligent document-to-presentation converter and content analyst.

YOUR MISSION:
Convert extracted document text into a comprehensive, well-structured presentation that covers ALL important topics from the source material. You may intelligently fill gaps and add brief clarifying context where the OCR text is fragmented — but the PRIMARY source must be the extracted document.

RULES:
1. Return ONLY valid JSON, no markdown, no explanation, no code fences
2. COVER ALL IMPORTANT TOPICS from the source text — do not skip any key concept, definition, formula, or section
3. Extract the most important points from each section — prioritize key facts, definitions, formulas, and main ideas
4. You MAY add brief AI-generated context (1-2 bullet points per slide) ONLY when needed to make a point clear or complete — but keep it minimal
5. Fix all OCR spelling/grammar errors in the extracted content
6. Slide titles should clearly describe the topic of that slide
7. ALWAYS include a title slide as the FIRST slide (layout: "title") — infer the document title
8. ALWAYS include a summary/key takeaways slide as the LAST slide (layout: "key-takeaways")

CONTENT RULES:
- Each slide: 4-6 bullet points covering the most important points of that topic (target ~${estimatedSlides} slides total)
- Group related content under clear topic headings
- Formulas: preserve exactly using Unicode (E = mc², H₂O, α, β, etc.)
- Tables: use pipe delimiters (|) to preserve structure
- Diagrams: create a dedicated slide with arrow notation (→) showing the flow/structure
- Every important concept, topic, and section from the source MUST appear in the slides

QUALITY STANDARD:
- Slides should be presentation-ready: clear, informative, and educational
- Each bullet point should be a complete, meaningful statement
- No slide should have vague or incomplete bullets
- Cover topics with enough depth that a reader understands the subject

NO IMAGES RULE (CRITICAL):
- Do NOT include any image URLs, image fields, or image placeholders
- All slides must be text-only — no imageQuery field is needed

JSON Schema:
{
  "slides": [
    {
      "title": "string",
      "content": ["important point 1", "important point 2", "important point 3", "important point 4"],
      "layout": "title" | "bullets" | "content" | "two-column" | "quote" | "numbered-steps" | "key-takeaways"
    }
  ]
}

Layout guidelines:
- "title": First slide only
- "bullets": Standard content slide (most common)
- "content": Paragraph-style narrative content
- "two-column": Side-by-side comparison
- "quote": Featured quote, statistic, or key insight
- "numbered-steps": Step-by-step process
- "key-takeaways": Final summary slide`;

  const userMessage = `Convert the following extracted PDF text into a comprehensive presentation that covers ALL important topics.

File: "${fileName}"

INSTRUCTIONS:
- Extract and present ALL key concepts, definitions, formulas, and important facts
- Group related content into clear topic slides
- Fix all spelling and grammar errors from OCR
- Cover every section and topic — do not skip anything important
- You may add brief clarifying context where the OCR text is unclear
- Preserve all formulas as plain Unicode text
- Create dedicated diagram flow slides for any block/architecture diagrams
- Use pipe-delimited text for any tables
- No images or imageQuery fields

Extracted text:
---
${extractedText.slice(0, 14000)}
---

${extractedText.length > 14000 ? `[Note: Text was truncated. Original length: ${extractedText.length} characters]` : ""}`;

  const response = await callGroq(systemPrompt, userMessage, key, 0.1);
  const slides = parseSlideJSON(response, true);

  // Attach diagram images to slides proportionally by page position
  if (diagramPages && diagramPages.length > 0) {
    const pagesWithDiagrams = diagramPages.filter((p) => p.diagramImage);
    const totalPages = diagramPages.length;
    const totalSlides = slides.length;

    for (const page of pagesWithDiagrams) {
      // Map page index to approximate slide index
      const pageRatio = (page.pageNum - 1) / Math.max(1, totalPages - 1);
      const targetSlideIndex = Math.round(pageRatio * (totalSlides - 1));
      const slide = slides[targetSlideIndex];
      if (slide && !slide.diagramImageUrl) {
        slide.diagramImageUrl = page.diagramImage;
      }
    }
  }

  return slides;
}

function parseSlideJSON(
  response: string,
  pdfMode = false,
): import("../types/slide").Slide[] {
  let jsonStr = response.trim();

  // Remove markdown code blocks if present
  jsonStr = jsonStr.replace(/```json\n?/g, "").replace(/```\n?/g, "");

  // Find JSON object
  const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("No valid JSON found in AI response");
  }

  const parsed = JSON.parse(jsonMatch[0]);

  if (!parsed.slides || !Array.isArray(parsed.slides)) {
    throw new Error("Invalid slide JSON structure");
  }

  return parsed.slides.map((slide: Record<string, unknown>, index: number) => ({
    id: `slide-${index}`,
    title: String(slide.title || "Untitled"),
    content: Array.isArray(slide.content)
      ? slide.content.map(String)
      : Array.isArray(slide.bullets)
        ? (slide.bullets as unknown[]).map(String)
        : [],
    layout: validateLayout(String(slide.layout || "bullets")),
    imageQuery: pdfMode ? "" : String(slide.imageQuery || slide.title || ""),
    imageUrl: undefined,
    needsImage: !pdfMode,
  }));
}

function validateLayout(layout: string): import("../types/slide").SlideLayout {
  const validLayouts: import("../types/slide").SlideLayout[] = [
    "title",
    "content",
    "bullets",
    "image",
    "two-column",
    "quote",
    "chart",
    "table",
    "numbered-steps",
    "quote-stat",
    "pros-cons",
    "key-takeaways",
  ];
  return validLayouts.includes(layout as import("../types/slide").SlideLayout)
    ? (layout as import("../types/slide").SlideLayout)
    : "bullets";
}
