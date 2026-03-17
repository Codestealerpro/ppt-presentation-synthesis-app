const BUILT_IN_UNSPLASH_KEY = "xNBDMBOB5b3FMjMBqvSLiI3bytJnFMFGjkFqFkLMhiA";

export function getUnsplashApiKey(): string {
  return localStorage.getItem("unsplash_api_key") || BUILT_IN_UNSPLASH_KEY;
}

export function setUnsplashApiKey(key: string): void {
  if (key.trim()) {
    localStorage.setItem("unsplash_api_key", key.trim());
  } else {
    localStorage.removeItem("unsplash_api_key");
  }
}

interface UnsplashPhoto {
  urls: {
    regular: string;
    small: string;
    thumb: string;
  };
  alt_description: string;
  description: string;
  tags?: { title: string }[];
}

// Technical/abstract domain keywords — these topics should never get nature/landscape photos
const TECHNICAL_DOMAINS = new Set([
  "blockchain",
  "crypto",
  "bitcoin",
  "ethereum",
  "ai",
  "ml",
  "machine learning",
  "deep learning",
  "neural",
  "algorithm",
  "data",
  "software",
  "code",
  "programming",
  "cybersecurity",
  "cloud",
  "devops",
  "database",
  "api",
  "microservices",
  "quantum",
  "robotics",
  "automation",
  "finance",
  "stock",
  "investment",
  "analytics",
  "science",
  "chemistry",
  "physics",
  "biology",
  "genetics",
  "neuroscience",
  "medical",
  "healthcare",
  "artificial intelligence",
  "machine learning",
  "data science",
  "deep learning",
  "internet of things",
  "iot",
  "virtual reality",
  "augmented reality",
  "web development",
  "smart contract",
  "cryptocurrency",
  "decentralized",
  "distributed",
  "architecture",
  "infrastructure",
  "network",
  "security",
  "encryption",
  "technology",
  "digital",
]);

const NATURE_WORDS = new Set([
  "mountain",
  "mountains",
  "nature",
  "landscape",
  "beach",
  "forest",
  "field",
  "tree",
  "trees",
  "sky",
  "ocean",
  "river",
  "lake",
  "grass",
  "flower",
  "waterfall",
  "desert",
  "jungle",
  "valley",
  "meadow",
  "cliff",
  "sunset",
  "sunrise",
  "fog",
  "mist",
  "snow",
  "winter",
  "autumn",
  "spring",
  "leaves",
  "woods",
  "outdoor",
  "outdoors",
  "wilderness",
  "countryside",
  "rural",
  "scenic",
  "panorama",
]);

/**
 * Returns true when the slide is about a technical, scientific, or abstract topic.
 */
export function isTechnicalTopic(title: string, content: string[]): boolean {
  const text = [title, ...content].join(" ").toLowerCase();
  for (const domain of TECHNICAL_DOMAINS) {
    if (text.includes(domain)) return true;
  }
  return false;
}

// Domain-specific visual keyword mappings for conceptual topics
const DOMAIN_VISUAL_KEYWORDS: Record<string, string[]> = {
  // Technology
  blockchain: [
    "blockchain-network cryptocurrency-digital ledger",
    "bitcoin-crypto distributed-ledger technology",
  ],
  crypto: [
    "cryptocurrency-bitcoin digital-currency blockchain",
    "crypto-trading digital-finance",
  ],
  bitcoin: [
    "bitcoin-cryptocurrency digital-currency",
    "crypto-blockchain digital-asset",
  ],
  ethereum: [
    "ethereum-blockchain smart-contract crypto",
    "digital-currency ethereum-network",
  ],
  "smart contract": [
    "blockchain-code digital-contract technology",
    "ethereum-network smart-contract",
  ],
  "artificial intelligence": [
    "artificial-intelligence robot machine-learning",
    "AI neural-network technology computer",
  ],
  "machine learning": [
    "machine-learning data neural-network AI",
    "data-science algorithm computer",
  ],
  "deep learning": [
    "deep-learning neural-network AI computer",
    "machine-learning algorithm technology",
  ],
  "neural network": [
    "neural-network brain AI deep-learning",
    "machine-learning algorithm visualization",
  ],
  cybersecurity: [
    "cybersecurity-hacker network-security digital",
    "data-protection encryption shield-lock",
  ],
  "data science": [
    "data-science analytics visualization computer",
    "big-data analysis chart dashboard",
  ],
  "cloud computing": [
    "cloud-computing server data-center",
    "cloud-technology infrastructure network",
  ],
  "internet of things": [
    "IoT connected-devices smart-technology",
    "sensor-network smart-home technology",
  ],
  iot: ["IoT smart-devices connected-technology", "sensor-network digital"],
  "quantum computing": [
    "quantum-computer chip technology",
    "quantum-physics supercomputer",
  ],
  "virtual reality": [
    "virtual-reality headset VR immersive",
    "augmented-reality technology digital",
  ],
  "augmented reality": [
    "augmented-reality AR mixed-reality",
    "digital-overlay technology",
  ],
  robotics: [
    "robot-automation manufacturing",
    "robotic-arm autonomous-robot technology",
  ],
  automation: [
    "automation-robot factory industrial",
    "robotic-process digital-automation",
  ],
  programming: [
    "programming-code laptop software",
    "software-development coding-screen",
  ],
  software: [
    "software-development code programming",
    "app-development laptop technology",
  ],
  "web development": [
    "web-development code website",
    "frontend-programming design",
  ],
  database: ["database-server data-storage SQL", "data-storage technology"],
  api: ["API-integration code software", "web-service interface technology"],
  devops: [
    "DevOps-pipeline continuous-integration",
    "software-deployment cloud",
  ],
  microservices: [
    "microservices-architecture distributed-system",
    "cloud-services technology",
  ],
  // Business & Finance
  finance: ["finance-money investment chart", "financial-market graph banking"],
  investment: [
    "investment stock-market financial",
    "growth-chart portfolio money",
  ],
  "stock market": ["stock-market trading financial", "wall-street chart graph"],
  cryptocurrency: [
    "cryptocurrency-bitcoin digital-currency",
    "crypto-market blockchain",
  ],
  banking: ["banking-finance institution", "financial-building corporate"],
  "supply chain": [
    "supply-chain logistics warehouse",
    "global-logistics shipping",
  ],
  marketing: ["marketing-strategy digital-brand", "advertising-campaign"],
  "digital marketing": [
    "digital-marketing social-media",
    "online-advertising SEO",
  ],
  entrepreneurship: [
    "entrepreneur-startup innovation",
    "business-launch office",
  ],
  startup: ["startup-office team entrepreneur", "business-innovation launch"],
  leadership: ["leadership-team meeting", "business-leader management"],
  management: ["business-management team office", "corporate-strategy meeting"],
  strategy: ["business-strategy planning chess", "corporate-planning"],
  sustainability: [
    "sustainability-green-energy eco",
    "renewable-energy environment",
  ],
  // Science & Health
  "climate change": [
    "climate-change global-warming",
    "environment-pollution science",
  ],
  environment: ["environment-green ecology", "clean-energy sustainability"],
  "renewable energy": [
    "renewable-energy solar-wind",
    "green-energy photovoltaic",
  ],
  "solar energy": ["solar-panels renewable-energy", "photovoltaic technology"],
  genetics: ["genetics-DNA helix laboratory", "gene-science molecular-biology"],
  dna: ["DNA double-helix genetics", "biology-science molecular"],
  medicine: ["medicine-healthcare doctor", "medical-research hospital"],
  healthcare: ["healthcare-medical hospital", "health-wellness doctor"],
  "mental health": [
    "mental-health wellness",
    "mindfulness-meditation psychology",
  ],
  neuroscience: ["neuroscience-brain neural", "brain-research science"],
  psychology: ["psychology-mind brain", "mental-health therapy"],
  biology: ["biology-science laboratory", "microscope-cells life-science"],
  chemistry: ["chemistry-laboratory chemical", "science-experiment reaction"],
  physics: ["physics-science quantum", "laboratory-experiment"],
  astronomy: ["astronomy-space telescope", "galaxy-stars universe"],
  space: ["space-galaxy stars", "universe-cosmos NASA"],
  // Education & Society
  education: ["education-learning school", "classroom-students knowledge"],
  "e-learning": ["e-learning online-education", "digital-learning virtual"],
  "social media": ["social-media network", "digital-communication platform"],
  communication: [
    "communication-network business",
    "digital-connection meeting",
  ],
  diversity: ["diversity-inclusion team", "multicultural equality"],
  "global economy": ["global-economy world-map", "international-trade"],
  globalization: ["globalization world-map", "international-business trade"],
  // Data & Analytics
  data: ["data-analytics visualization dashboard", "big-data chart science"],
  analytics: [
    "analytics-dashboard chart",
    "data-visualization business-intelligence",
  ],
  "data visualization": [
    "data-visualization chart",
    "infographic-analytics dashboard",
  ],
  "big data": ["big-data server analytics", "information-technology cloud"],
  metrics: ["metrics-dashboard KPI performance", "analytics-chart business"],
  // Economics & Markets
  economics: ["economics-market graph", "financial-economy chart"],
  "economic growth": ["economic-growth chart GDP", "financial-development"],
  "market analysis": [
    "market-analysis chart business",
    "competitive-landscape data",
  ],
  "consumer behavior": [
    "consumer-behavior shopping",
    "customer-psychology retail",
  ],
  "e-commerce": ["e-commerce online-shopping", "digital-retail marketplace"],
  // Health & Wellness
  "public health": [
    "public-health community healthcare",
    "medical-wellness hospital",
  ],
  nutrition: ["nutrition healthy-food", "diet-wellness vegetables"],
  fitness: ["fitness-exercise gym", "health-workout sport"],
  "medical research": ["medical-research laboratory", "clinical-trial science"],
  // Collaboration & People
  collaboration: ["collaboration-team meeting", "teamwork-office group"],
  teamwork: ["teamwork-collaboration office", "team-success group"],
  "human resources": ["human-resources people", "HR-team management"],
  "remote work": ["remote-work laptop home", "work-from-home virtual"],
  // Abstract & Conceptual
  growth: ["growth-chart upward business", "progress-success"],
  success: ["success-achievement trophy", "business-goal accomplishment"],
  innovation: ["innovation-lightbulb idea creative", "technology-innovation"],
  future: ["future-technology vision", "innovation-horizon next-generation"],
  transformation: ["transformation-change business", "evolution-growth"],
  disruption: [
    "disruption-innovation change",
    "industry-disruption technology",
  ],
  // Infrastructure & Operations
  infrastructure: [
    "infrastructure-network technology",
    "city-infrastructure building",
  ],
  logistics: ["logistics-shipping warehouse", "supply-chain transport"],
  manufacturing: [
    "manufacturing-factory production",
    "industrial-production assembly",
  ],
  "project management": ["project-management planning", "agile-scrum timeline"],
};

/**
 * Extract context-aware search keywords from a slide's title, content, and imageQuery.
 * Returns an ordered array of search queries from most specific to most general.
 */
export function extractSlideSearchQueries(
  title: string,
  content: string[],
  imageQuery: string,
): string[] {
  const queries: string[] = [];

  // 1. Always use the AI-generated imageQuery first (it is intentionally specific)
  if (imageQuery?.trim()) {
    const cleanQuery = imageQuery
      .replace(/[^a-zA-Z0-9 \-]/g, " ")
      .trim()
      .split(/\s+/)
      .slice(0, 6)
      .join(" ");
    if (cleanQuery.length > 3) {
      queries.push(cleanQuery);
    }
  }

  // 2. Check domain-specific visual keywords from title + content
  const titleLower = title.toLowerCase();
  const contentText = content.join(" ").toLowerCase();

  let bestDomainMatch: string | null = null;
  let bestMatchScore = 0;

  for (const [domain] of Object.entries(DOMAIN_VISUAL_KEYWORDS)) {
    let score = 0;
    if (titleLower.includes(domain)) score += 4;
    if (contentText.includes(domain)) score += 2;
    const domainWords = domain.split(" ");
    if (domainWords.length > 1) {
      const matchedWords = domainWords.filter(
        (w) => titleLower.includes(w) && w.length > 3,
      );
      if (matchedWords.length === domainWords.length) score += 2;
      else if (matchedWords.length > 0) score += 1;
    }
    if (score > bestMatchScore) {
      bestMatchScore = score;
      bestDomainMatch = domain;
    }
  }

  if (bestDomainMatch && bestMatchScore > 0) {
    const domainQueries = DOMAIN_VISUAL_KEYWORDS[bestDomainMatch];
    queries.push(...domainQueries.slice(0, 2));
  }

  // 3. Build a hyphenated query from title words for tighter Unsplash matching
  const titleWords = title
    .replace(/[^a-zA-Z0-9 ]/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOP_WORDS.has(w.toLowerCase()));

  if (titleWords.length >= 2) {
    // Use hyphenated compound words for more precise results
    queries.push(titleWords.slice(0, 4).join("-"));
  } else if (titleWords.length === 1) {
    queries.push(titleWords[0]);
  }

  // 4. Extract key nouns from content for a richer query
  const contentKeywords = extractKeywordsFromContent(content);
  if (contentKeywords.length > 0 && titleWords.length > 0) {
    const contentQuery = [titleWords[0], ...contentKeywords.slice(0, 3)].join(
      " ",
    );
    queries.push(contentQuery);
  } else if (contentKeywords.length > 0) {
    queries.push(contentKeywords.slice(0, 4).join(" "));
  }

  // 5. Full title as fallback
  const fullTitle = title.replace(/[^a-zA-Z0-9 ]/g, " ").trim();
  if (fullTitle && fullTitle.length > 2) {
    queries.push(fullTitle);
  }

  // Deduplicate while preserving order
  const seen = new Set<string>();
  return queries.filter((q) => {
    const key = q.toLowerCase().trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "are",
  "but",
  "not",
  "you",
  "all",
  "can",
  "had",
  "her",
  "was",
  "one",
  "our",
  "out",
  "day",
  "get",
  "has",
  "him",
  "his",
  "how",
  "its",
  "may",
  "new",
  "now",
  "old",
  "see",
  "two",
  "way",
  "who",
  "boy",
  "did",
  "does",
  "let",
  "put",
  "say",
  "she",
  "too",
  "use",
  "with",
  "this",
  "that",
  "from",
  "they",
  "will",
  "been",
  "have",
  "more",
  "when",
  "what",
  "your",
  "each",
  "into",
  "than",
  "then",
  "them",
  "some",
  "also",
  "over",
  "such",
  "very",
  "just",
  "like",
  "make",
  "most",
  "only",
  "take",
  "time",
  "well",
  "even",
  "back",
  "good",
  "know",
  "much",
  "need",
  "same",
  "tell",
  "work",
  "year",
  "about",
  "after",
  "again",
  "being",
  "could",
  "every",
  "first",
  "found",
  "great",
  "large",
  "never",
  "other",
  "place",
  "right",
  "small",
  "still",
  "their",
  "there",
  "these",
  "think",
  "those",
  "three",
  "under",
  "where",
  "which",
  "while",
  "world",
  "would",
  "write",
  "slide",
  "introduction",
  "conclusion",
  "overview",
  "summary",
  "key",
  "points",
  "main",
  "important",
]);

function extractKeywordsFromContent(content: string[]): string[] {
  const allText = content.join(" ");
  const words = allText
    .replace(/[^a-zA-Z0-9 ]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 4 && !STOP_WORDS.has(w.toLowerCase()));

  const freq: Record<string, number> = {};
  for (const word of words) {
    const lower = word.toLowerCase();
    freq[lower] = (freq[lower] || 0) + 1;
  }

  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word]) => word);
}

/**
 * Fetch an image from Unsplash with relevance scoring.
 * Scores each result against query keywords and penalizes nature/landscape
 * images when the topic is technical/abstract.
 */
async function searchUnsplashWithRelevance(
  query: string,
  apiKey: string,
  technical: boolean,
): Promise<string | null> {
  try {
    const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=20&orientation=landscape&content_filter=high&client_id=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.results || data.results.length === 0) return null;

    const queryKeywords = query
      .toLowerCase()
      .split(/[\s\-]+/)
      .filter((w) => w.length > 2);

    let bestResult: { url: string; score: number } | null = null;

    for (const photo of data.results as UnsplashPhoto[]) {
      const descText = [
        photo.description || "",
        photo.alt_description || "",
        ...(photo.tags || []).map((t) => t.title || ""),
      ]
        .join(" ")
        .toLowerCase();

      let score = 0;

      for (const kw of queryKeywords) {
        if (descText.includes(kw)) score += 2;
      }

      // Penalize nature/landscape photos for technical topics
      if (technical) {
        for (const nw of NATURE_WORDS) {
          if (descText.includes(nw)) score -= 3;
        }
      }

      if (!bestResult || score > bestResult.score) {
        bestResult = { url: photo.urls.regular, score };
      }
    }

    // Only return if we found something non-negative
    if (bestResult && bestResult.score >= 0) return bestResult.url;
    return null;
  } catch {
    return null;
  }
}

/**
 * Fetch an image for a slide using only the slide's own title, content, and imageQuery.
 */
export async function fetchImageForSlide(
  slideTitle: string,
  slideContent: string[],
  imageQuery?: string,
): Promise<string | null> {
  const apiKey = getUnsplashApiKey();
  const technical = isTechnicalTopic(slideTitle, slideContent);

  const queries = extractSlideSearchQueries(
    slideTitle,
    slideContent,
    imageQuery || "",
  );

  for (const q of queries) {
    const result = await searchUnsplashWithRelevance(q, apiKey, technical);
    if (result) return result;
  }

  return null;
}

export async function enhanceSlidesWithImages(
  slides: import("../types/slide").Slide[],
  onProgress?: (current: number, total: number) => void,
): Promise<import("../types/slide").Slide[]> {
  const { enhanceSlidesWithImages: enhance } = await import(
    "../utils/slideEnhancer"
  );
  return enhance(slides, onProgress);
}
