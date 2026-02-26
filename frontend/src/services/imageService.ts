const BUILT_IN_UNSPLASH_KEY = 'xNBDMBOB5b3FMjMBqvSLiI3bytJnFMFGjkFqFkLMhiA';

export function getUnsplashApiKey(): string {
  return localStorage.getItem('unsplash_api_key') || BUILT_IN_UNSPLASH_KEY;
}

export function setUnsplashApiKey(key: string): void {
  if (key.trim()) {
    localStorage.setItem('unsplash_api_key', key.trim());
  } else {
    localStorage.removeItem('unsplash_api_key');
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
}

// Domain-specific visual keyword mappings for conceptual topics
const DOMAIN_VISUAL_KEYWORDS: Record<string, string[]> = {
  // Technology
  blockchain: ['blockchain network', 'cryptocurrency digital', 'distributed ledger technology', 'bitcoin crypto'],
  crypto: ['cryptocurrency bitcoin', 'digital currency blockchain', 'crypto trading'],
  bitcoin: ['bitcoin cryptocurrency', 'digital currency', 'crypto blockchain'],
  ethereum: ['ethereum blockchain', 'smart contract crypto', 'digital currency'],
  'smart contract': ['blockchain code', 'digital contract technology', 'ethereum network'],
  'artificial intelligence': ['artificial intelligence robot', 'AI machine learning', 'neural network technology'],
  'machine learning': ['machine learning data', 'neural network AI', 'data science algorithm'],
  'deep learning': ['deep learning neural network', 'AI brain technology', 'machine learning'],
  'neural network': ['neural network brain', 'AI deep learning', 'machine learning'],
  cybersecurity: ['cybersecurity hacker', 'network security shield', 'data protection lock'],
  'data science': ['data science analytics', 'big data visualization', 'data analysis chart'],
  'cloud computing': ['cloud computing server', 'data center cloud', 'cloud technology'],
  'internet of things': ['IoT connected devices', 'smart home technology', 'connected sensors'],
  iot: ['IoT smart devices', 'connected technology', 'sensor network'],
  'quantum computing': ['quantum computer chip', 'quantum physics technology', 'supercomputer'],
  'virtual reality': ['virtual reality headset', 'VR immersive technology', 'augmented reality'],
  'augmented reality': ['augmented reality AR', 'mixed reality technology', 'digital overlay'],
  robotics: ['robot automation', 'robotic arm manufacturing', 'autonomous robot'],
  automation: ['automation robot factory', 'industrial automation', 'robotic process'],
  programming: ['programming code laptop', 'software development', 'coding screen'],
  software: ['software development code', 'programming laptop', 'app development'],
  'web development': ['web development code', 'website design', 'frontend programming'],
  database: ['database server', 'data storage', 'SQL database'],
  api: ['API integration code', 'software interface', 'web service'],
  devops: ['DevOps pipeline', 'continuous integration', 'software deployment'],
  microservices: ['microservices architecture', 'distributed system', 'cloud services'],
  // Business & Finance
  finance: ['finance money investment', 'financial market chart', 'banking economy'],
  investment: ['investment stock market', 'financial growth chart', 'portfolio money'],
  'stock market': ['stock market trading', 'financial chart graph', 'wall street'],
  cryptocurrency: ['cryptocurrency bitcoin', 'digital currency blockchain', 'crypto market'],
  banking: ['banking finance', 'bank building', 'financial institution'],
  'supply chain': ['supply chain logistics', 'warehouse shipping', 'global logistics'],
  marketing: ['marketing strategy', 'digital marketing', 'brand advertising'],
  'digital marketing': ['digital marketing social media', 'online advertising', 'SEO strategy'],
  entrepreneurship: ['entrepreneur startup', 'business innovation', 'startup office'],
  startup: ['startup office team', 'entrepreneur innovation', 'business launch'],
  leadership: ['leadership team meeting', 'business leader', 'management strategy'],
  management: ['business management team', 'office meeting', 'corporate strategy'],
  strategy: ['business strategy planning', 'chess strategy', 'corporate planning'],
  innovation: ['innovation lightbulb idea', 'creative technology', 'business innovation'],
  sustainability: ['sustainability green energy', 'eco-friendly environment', 'renewable energy'],
  // Science & Health
  'climate change': ['climate change global warming', 'environment pollution', 'melting ice'],
  environment: ['environment nature green', 'ecology sustainability', 'clean energy'],
  'renewable energy': ['renewable energy solar wind', 'green energy', 'solar panels'],
  'solar energy': ['solar panels energy', 'renewable solar power', 'photovoltaic'],
  genetics: ['genetics DNA helix', 'gene science laboratory', 'molecular biology'],
  dna: ['DNA double helix', 'genetics molecular', 'biology science'],
  medicine: ['medicine healthcare doctor', 'medical research', 'hospital health'],
  healthcare: ['healthcare medical', 'hospital doctor', 'health wellness'],
  'mental health': ['mental health wellness', 'mindfulness meditation', 'psychology therapy'],
  neuroscience: ['neuroscience brain', 'neural science', 'brain research'],
  psychology: ['psychology mind brain', 'mental health therapy', 'human behavior'],
  biology: ['biology science laboratory', 'microscope cells', 'life science'],
  chemistry: ['chemistry laboratory', 'chemical reaction', 'science experiment'],
  physics: ['physics science', 'quantum physics', 'laboratory experiment'],
  astronomy: ['astronomy space telescope', 'galaxy stars', 'universe cosmos'],
  space: ['space galaxy stars', 'universe cosmos', 'NASA rocket'],
  // Education & Society
  education: ['education learning school', 'classroom students', 'knowledge books'],
  'e-learning': ['e-learning online education', 'digital learning', 'virtual classroom'],
  'social media': ['social media network', 'digital communication', 'online platform'],
  communication: ['communication network', 'business meeting', 'digital connection'],
  diversity: ['diversity inclusion team', 'multicultural people', 'equality'],
  'global economy': ['global economy world map', 'international trade', 'globalization'],
  globalization: ['globalization world map', 'international business', 'global trade'],
  // ── 15+ NEW DOMAIN CATEGORIES ──────────────────────────────────────────────
  // Strategy & Planning
  'digital transformation': ['digital transformation technology', 'business digitization', 'tech modernization office'],
  'competitive advantage': ['competitive advantage business', 'market leadership strategy', 'business competition chess'],
  'risk management': ['risk management assessment', 'business risk analysis', 'safety shield protection'],
  'organizational culture': ['organizational culture team', 'company culture office', 'workplace diversity collaboration'],
  'market trends': ['market trends graph', 'business trend analysis', 'market growth chart'],
  'customer experience': ['customer experience service', 'user satisfaction smile', 'customer journey map'],
  'product development': ['product development design', 'prototype engineering', 'product launch innovation'],
  'business model': ['business model canvas', 'revenue strategy planning', 'corporate structure diagram'],
  // Data & Analytics
  data: ['data analytics visualization', 'big data chart', 'data science dashboard'],
  analytics: ['analytics dashboard chart', 'data visualization graph', 'business intelligence'],
  'data visualization': ['data visualization chart', 'infographic analytics', 'dashboard metrics'],
  'big data': ['big data server', 'data analytics cloud', 'information technology'],
  metrics: ['metrics dashboard KPI', 'performance analytics chart', 'business measurement'],
  // Economics & Markets
  economics: ['economics market graph', 'financial economy chart', 'GDP growth'],
  'economic growth': ['economic growth chart', 'GDP prosperity', 'financial development'],
  'market analysis': ['market analysis chart', 'business research data', 'competitive landscape'],
  'consumer behavior': ['consumer behavior shopping', 'customer psychology', 'retail market'],
  'e-commerce': ['e-commerce online shopping', 'digital retail store', 'online marketplace'],
  // Health & Wellness
  'public health': ['public health community', 'healthcare system hospital', 'medical wellness'],
  nutrition: ['nutrition healthy food', 'diet wellness', 'healthy eating vegetables'],
  fitness: ['fitness exercise gym', 'health workout', 'active lifestyle sport'],
  'medical research': ['medical research laboratory', 'clinical trial science', 'pharmaceutical lab'],
  // Environment & Energy
  'green technology': ['green technology solar', 'eco innovation', 'clean energy wind'],
  'carbon footprint': ['carbon footprint emissions', 'climate pollution factory', 'greenhouse gas'],
  'circular economy': ['circular economy recycling', 'sustainable business loop', 'waste reduction'],
  'smart city': ['smart city technology', 'urban innovation infrastructure', 'connected city'],
  // Collaboration & People
  collaboration: ['collaboration team meeting', 'teamwork office', 'group project together'],
  teamwork: ['teamwork collaboration office', 'team success together', 'group achievement'],
  'human resources': ['human resources people', 'HR team management', 'employee workforce'],
  'remote work': ['remote work laptop home', 'work from home office', 'virtual team meeting'],
  // Abstract & Conceptual
  growth: ['growth chart upward', 'business growth success', 'plant growth progress'],
  success: ['success achievement trophy', 'business goal accomplishment', 'winner podium'],
  challenge: ['challenge obstacle overcome', 'problem solving puzzle', 'difficulty hurdle'],
  opportunity: ['opportunity door open', 'business chance growth', 'new horizon path'],
  future: ['future technology vision', 'innovation horizon', 'next generation concept'],
  vision: ['vision future planning', 'strategic vision telescope', 'goal horizon'],
  transformation: ['transformation change butterfly', 'business evolution', 'metamorphosis growth'],
  disruption: ['disruption innovation change', 'industry disruption technology', 'market shift'],
  // Science & Research
  research: ['research laboratory science', 'academic study books', 'scientific experiment'],
  'scientific method': ['scientific method experiment', 'research hypothesis lab', 'science process'],
  nanotechnology: ['nanotechnology microscopic', 'nano science particles', 'molecular engineering'],
  biotechnology: ['biotechnology lab research', 'biotech science', 'genetic engineering'],
  // Infrastructure & Operations
  infrastructure: ['infrastructure network', 'city infrastructure building', 'technology backbone'],
  logistics: ['logistics shipping warehouse', 'supply chain transport', 'delivery network'],
  manufacturing: ['manufacturing factory production', 'industrial production line', 'assembly plant'],
  'project management': ['project management planning', 'agile scrum board', 'timeline milestone'],
};

/**
 * Extract context-aware search keywords from a slide's title, content, and imageQuery.
 * Returns an ordered array of search queries from most specific to most general.
 * Does NOT fall back to a global presentation topic — all queries are slide-specific.
 */
export function extractSlideSearchQueries(
  title: string,
  content: string[],
  imageQuery: string
): string[] {
  const queries: string[] = [];

  // 1. Use the AI-generated imageQuery if it's specific enough (not just the title)
  if (imageQuery && imageQuery.trim() && imageQuery.toLowerCase() !== title.toLowerCase()) {
    const cleanQuery = imageQuery.replace(/[^a-zA-Z0-9 ]/g, ' ').trim().split(/\s+/).slice(0, 6).join(' ');
    if (cleanQuery.length > 3) {
      queries.push(cleanQuery);
    }
  }

  // 2. Check domain-specific visual keywords from title + content
  const titleLower = title.toLowerCase();
  const contentText = content.join(' ').toLowerCase();

  // Find best domain match from title + content (no topic fallback)
  let bestDomainMatch: string | null = null;
  let bestMatchScore = 0;

  for (const [domain, _keywords] of Object.entries(DOMAIN_VISUAL_KEYWORDS)) {
    let score = 0;
    if (titleLower.includes(domain)) score += 4;
    if (contentText.includes(domain)) score += 2;
    // Also check multi-word domain phrases split into words
    const domainWords = domain.split(' ');
    if (domainWords.length > 1) {
      const matchedWords = domainWords.filter(w => titleLower.includes(w) && w.length > 3);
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

  // 3. Build a query from title words (slide-specific, no topic)
  const titleWords = title
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOP_WORDS.has(w.toLowerCase()));

  if (titleWords.length > 0) {
    queries.push(titleWords.slice(0, 5).join(' '));
  }

  // 4. Extract key nouns from content for a richer slide-specific query
  const contentKeywords = extractKeywordsFromContent(content);
  if (contentKeywords.length > 0 && titleWords.length > 0) {
    const contentQuery = [titleWords[0], ...contentKeywords.slice(0, 3)].join(' ');
    queries.push(contentQuery);
  } else if (contentKeywords.length > 0) {
    queries.push(contentKeywords.slice(0, 4).join(' '));
  }

  // 5. Use the full slide title as fallback (not a generic term)
  const fullTitle = title.replace(/[^a-zA-Z0-9 ]/g, ' ').trim();
  if (fullTitle && fullTitle.length > 2) {
    queries.push(fullTitle);
  }

  // 6. Combine title + top content keyword as a last resort
  if (titleWords.length > 0 && contentKeywords.length > 0) {
    queries.push(`${titleWords[0]} ${contentKeywords[0]}`);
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
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her',
  'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'its',
  'may', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'boy', 'did', 'does',
  'let', 'put', 'say', 'she', 'too', 'use', 'with', 'this', 'that', 'from',
  'they', 'will', 'been', 'have', 'more', 'when', 'what', 'your', 'each',
  'into', 'than', 'then', 'them', 'some', 'also', 'over', 'such', 'very',
  'just', 'like', 'make', 'most', 'only', 'take', 'time', 'well', 'even',
  'back', 'good', 'know', 'much', 'need', 'same', 'tell', 'work', 'year',
  'about', 'after', 'again', 'being', 'could', 'every', 'first', 'found',
  'great', 'large', 'never', 'other', 'place', 'right', 'small', 'still',
  'their', 'there', 'these', 'think', 'those', 'three', 'under', 'where',
  'which', 'while', 'world', 'would', 'write', 'slide', 'introduction',
  'conclusion', 'overview', 'summary', 'key', 'points', 'main', 'important',
]);

/**
 * Extract meaningful keywords from slide content bullets.
 */
function extractKeywordsFromContent(content: string[]): string[] {
  const allText = content.join(' ');
  const words = allText
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 4 && !STOP_WORDS.has(w.toLowerCase()));

  // Count word frequency
  const freq: Record<string, number> = {};
  for (const word of words) {
    const lower = word.toLowerCase();
    freq[lower] = (freq[lower] || 0) + 1;
  }

  // Sort by frequency and return top keywords
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word]) => word);
}

async function searchUnsplash(query: string, apiKey: string): Promise<string | null> {
  try {
    const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=10&orientation=landscape&client_id=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.results && data.results.length > 0) {
      // Pick a random result from top 5 for variety
      const pool = data.results.slice(0, Math.min(5, data.results.length));
      const photo: UnsplashPhoto = pool[Math.floor(Math.random() * pool.length)];
      return photo.urls.regular;
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Fetch an image for a slide using only the slide's own title, content, and imageQuery.
 * No global topic fallback — every query is derived from the individual slide's context.
 */
export async function fetchImageForSlide(
  slideTitle: string,
  slideContent: string[],
  imageQuery?: string
): Promise<string | null> {
  const apiKey = getUnsplashApiKey();

  // Build context-aware queries using only slide-specific data
  const queries = extractSlideSearchQueries(
    slideTitle,
    slideContent,
    imageQuery || ''
  );

  for (const q of queries) {
    const result = await searchUnsplash(q, apiKey);
    if (result) return result;
  }

  return null;
}

export async function enhanceSlidesWithImages(
  slides: import('../types/slide').Slide[],
  onProgress?: (current: number, total: number) => void
): Promise<import('../types/slide').Slide[]> {
  const { enhanceSlidesWithImages: enhance } = await import('../utils/slideEnhancer');
  return enhance(slides, onProgress);
}
