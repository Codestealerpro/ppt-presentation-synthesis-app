const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile';

export function getGroqApiKey(): string | null {
  return localStorage.getItem('groq_api_key');
}

export function setGroqApiKey(key: string): void {
  localStorage.setItem('groq_api_key', key);
}

async function callGroq(systemPrompt: string, userMessage: string, apiKey: string): Promise<string> {
  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.7,
      max_tokens: 4096,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Groq API error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || '';
}

export async function correctOCRText(rawText: string, apiKey: string): Promise<string> {
  const systemPrompt = `You are an expert text correction assistant. Your task is to correct OCR-extracted text.
Instructions:
- Correct spelling errors from OCR text
- Reconstruct proper English sentences
- Preserve meaning exactly
- Do NOT summarize
- Do NOT remove information
- Return clean paragraphs
- Fix broken words, missing spaces, and punctuation errors
- Maintain the original structure and all content`;

  const userMessage = `Please correct the following OCR-extracted text:\n\n${rawText}`;

  try {
    const corrected = await callGroq(systemPrompt, userMessage, apiKey);
    return corrected.trim() || rawText;
  } catch (error) {
    console.warn('OCR correction failed, using raw text:', error);
    return rawText;
  }
}

export async function generateSlidesFromTopic(
  topic: string,
  audience: string,
  tone: string,
  targetSlideCount: number,
  apiKey?: string
): Promise<import('../types/slide').Slide[]> {
  const key = apiKey || getGroqApiKey();
  if (!key) {
    throw new Error('Groq API key is required. Please configure it in settings.');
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
9. imageQuery must be SPECIFIC and visually descriptive for the slide content — used to fetch a relevant Unsplash photo
10. Maintain logical flow across slides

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
Target audience: ${audience || 'general audience'}
Tone: ${tone || 'professional'}
Target slide count: ${targetSlideCount} slides (use as guideline, adapt to content depth)

Structure MUST include:
1. Title slide
2. Introduction slide
3. At least 2 key point slides
4. Conclusion slide

Generate comprehensive, educational slides with substantive content.`;

  const response = await callGroq(systemPrompt, userMessage, key);
  return parseSlideJSON(response, false);
}

export async function generateSlidesFromOCR(
  correctedText: string,
  targetSlideCount: number,
  apiKey: string
): Promise<import('../types/slide').Slide[]> {
  const systemPrompt = `You are an expert presentation designer. Convert document text into a professional presentation in JSON format.

CRITICAL REQUIREMENTS:
1. Return ONLY valid JSON, no markdown, no explanation
2. Generate approximately ${targetSlideCount} slides (adapt based on content depth)
3. ALWAYS include a title slide as the FIRST slide (layout: "title")
4. ALWAYS include a conclusion/summary slide as the LAST slide (layout: "key-takeaways")
5. Each content slide MUST have 4-6 meaningful, substantive bullet points
6. Do NOT over-summarize - preserve all important information from the document
7. imageQuery must be SPECIFIC to the slide content
8. Maintain logical flow and document structure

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
}`;

  const userMessage = `Convert the following document text into a presentation with approximately ${targetSlideCount} slides:

${correctedText}`;

  const response = await callGroq(systemPrompt, userMessage, apiKey);
  return parseSlideJSON(response, false);
}

/**
 * Generate slides from OCR-extracted PDF text using Groq AI.
 * Faithfully extracts ALL content — text, formulas (plain Unicode), tables,
 * and diagrams (dedicated text-flow slides). No images are included.
 */
export async function generateSlidesFromOCRText(
  extractedText: string,
  fileName: string,
  apiKey?: string
): Promise<import('../types/slide').Slide[]> {
  const key = apiKey || getGroqApiKey();
  if (!key) {
    throw new Error('Groq API key is required. Please configure it in settings.');
  }

  // Estimate slide count based on text length (roughly 1 slide per 300 chars, min 5, max 20)
  const estimatedSlides = Math.min(20, Math.max(5, Math.floor(extractedText.length / 300)));

  const systemPrompt = `You are an expert presentation designer. Your task is to convert extracted PDF document text into a professional, well-structured presentation in JSON format.

CRITICAL REQUIREMENTS:
1. Return ONLY valid JSON — no markdown, no explanation, no code fences
2. Generate approximately ${estimatedSlides} slides (adapt based on content depth and structure)
3. ALWAYS include a title slide as the FIRST slide (layout: "title") — infer the document title from the content
4. ALWAYS include a summary/conclusion slide as the LAST slide (layout: "key-takeaways")
5. Each content slide MUST have 4-6 meaningful, substantive bullet points
6. Intelligently chunk the text into logical slides based on: topic breaks, headings, sections, and paragraph structure
7. Do NOT over-summarize — extract ALL content faithfully from the document WITHOUT omission, paraphrasing, or summarisation
8. Each distinct topic, section, or concept should become its own slide
9. Maintain the logical flow and structure of the original document

CONTENT EXTRACTION RULES (MANDATORY):
10. HEADINGS: Use all headings from the PDF as slide titles where appropriate
11. BODY TEXT: Include all paragraphs, explanatory content, and body text — do not skip or condense
12. BULLET POINTS & NUMBERED LISTS: Preserve their structure exactly as they appear in the source
13. TABLES: Represent tables as text-based grids using pipe delimiters (|) to show rows and columns clearly. Example: "| Column A | Column B | Column C |" on one line, then "| Value 1 | Value 2 | Value 3 |" on the next
14. MATHEMATICAL & CHEMICAL FORMULAS: Extract ALL formulas exactly as they appear, using Unicode characters for superscripts (⁰¹²³⁴⁵⁶⁷⁸⁹), subscripts (₀₁₂₃₄₅₆₇₈₉), Greek letters (α β γ δ ε ζ η θ λ μ π σ τ φ ω Σ Δ Ω), and operators (∑ ∫ ∂ √ ∞ ≈ ≠ ≤ ≥ ×). Do NOT convert formulas to LaTeX, images, or any other format. Preserve them verbatim as readable plain text. Examples: E = mc², H₂O, CO₂, ∑(xᵢ), ∫f(x)dx, F = ma, PV = nRT
15. DIAGRAMS & ARCHITECTURE FLOWS: When you identify a block diagram, architecture diagram, flowchart, or system diagram description in the text, create a DEDICATED slide for it. The slide title should describe the diagram (e.g., "System Architecture Flow", "Block Diagram: Signal Processing"). The content must present the diagram as a structured text-based flow showing components and their directional relationships using arrow notation (→) for sequential flows or indented hierarchy for nested structures. Show the complete flow in logical top-to-bottom or left-to-right reading order. Example content items: "Input Signal → Pre-Amplifier → Filter → ADC → DSP → Output", "Layer 1: Presentation → Layer 2: Business Logic → Layer 3: Data Access → Layer 4: Database"

NO IMAGES RULE (CRITICAL):
16. Do NOT include any image URLs, image fields, or image placeholders in the generated slides
17. All slides must be text-only — no imageQuery field is needed
18. Do NOT reference images from the PDF or suggest fetching images

JSON Schema (return exactly this structure):
{
  "slides": [
    {
      "title": "string",
      "content": ["bullet point 1", "bullet point 2", "bullet point 3", "bullet point 4"],
      "layout": "title" | "bullets" | "content" | "two-column" | "quote" | "numbered-steps" | "key-takeaways"
    }
  ]
}

Layout guidelines:
- "title": First slide only — large title with subtitle as first content item
- "bullets": Standard content slide with bullet points (most common)
- "content": Paragraph-style narrative content
- "two-column": Side-by-side comparison or contrast
- "quote": Featured quote, statistic, or key insight
- "numbered-steps": Step-by-step process or procedure
- "key-takeaways": Final summary slide with key points`;

  const userMessage = `Convert the following extracted PDF text (from file: "${fileName}") into a well-structured presentation.

Analyze the content carefully, identify ALL topics, sections, formulas, tables, and diagrams. Create logical slides that preserve ALL information faithfully — do not omit or summarize any content:

---
${extractedText.slice(0, 12000)}
---

${extractedText.length > 12000 ? `[Note: Text was truncated to 12,000 characters. Original length: ${extractedText.length} characters]` : ''}

Generate a comprehensive presentation that covers ALL the content from this document. Remember:
- No images or imageQuery fields
- Preserve all formulas as plain Unicode text
- Create dedicated diagram flow slides for any block/architecture diagrams
- Use pipe-delimited text for any tables
- Extract content faithfully without summarisation`;

  const response = await callGroq(systemPrompt, userMessage, key);
  return parseSlideJSON(response, true);
}

function parseSlideJSON(response: string, pdfMode: boolean = false): import('../types/slide').Slide[] {
  let jsonStr = response.trim();

  // Remove markdown code blocks if present
  jsonStr = jsonStr.replace(/```json\n?/g, '').replace(/```\n?/g, '');

  // Find JSON object
  const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('No valid JSON found in AI response');
  }

  const parsed = JSON.parse(jsonMatch[0]);

  if (!parsed.slides || !Array.isArray(parsed.slides)) {
    throw new Error('Invalid slide JSON structure');
  }

  return parsed.slides.map((slide: Record<string, unknown>, index: number) => ({
    id: `slide-${index}`,
    title: String(slide.title || 'Untitled'),
    content: Array.isArray(slide.content)
      ? slide.content.map(String)
      : Array.isArray(slide.bullets)
      ? (slide.bullets as unknown[]).map(String)
      : [],
    layout: validateLayout(String(slide.layout || 'bullets')),
    imageQuery: pdfMode ? '' : String(slide.imageQuery || slide.title || ''),
    imageUrl: undefined,
    needsImage: !pdfMode, // PDF mode slides never need images
  }));
}

function validateLayout(layout: string): import('../types/slide').SlideLayout {
  const validLayouts: import('../types/slide').SlideLayout[] = [
    'title',
    'content',
    'bullets',
    'image',
    'two-column',
    'quote',
    'chart',
    'table',
    'numbered-steps',
    'quote-stat',
    'pros-cons',
    'key-takeaways',
  ];
  return validLayouts.includes(layout as import('../types/slide').SlideLayout)
    ? (layout as import('../types/slide').SlideLayout)
    : 'bullets';
}
