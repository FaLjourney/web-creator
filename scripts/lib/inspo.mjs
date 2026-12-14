// Shared rules for the Inspo reference-site index (references/inspo.md): the two screenshot hosts the index
// may point to, its columns and vocabulary, the limits on the text it copies from the upstream catalogue, and
// the brief's switch. inspo-refresh.mjs writes the index under these rules, inspo-candidates.mjs refuses an
// index that breaks them, and validate-reference-sites.mjs reads the hosts and the switch from here (#54).
// Node built-ins only.

// The only places a candidate's screenshots and screen pages may be. The index header must name exactly these;
// an index edited to point elsewhere is refused, because the agent opens these links.
export const IMAGE_BASE = 'https://0nme3pk5am3urwa9.public.blob.vercel-storage.com/captures/';
export const SCREEN_PAGE = 'https://inspomcp.dev/screens/';

// The columns of sites.tsv, in order. Lists are joined with ","; h1 is "px/weight/line-height";
// an unknown value is empty.
export const COLUMNS = ['slug', 'site', 'title', 'url', 'page', 'mode', 'industry', 'vibe', 'macrostructure',
  'paper', 'display', 'accent', 'palette', 'fonts', 'h1', 'body_px', 'space_max_px', 'container_px',
  'quality', 'flags', 'hero_v', 'mobile_v', 'other_pages'];

export const VOCAB = {
  industry: ['agency', 'ai', 'architecture', 'automotive', 'consumer-tech', 'creator', 'crypto', 'culture',
    'developer-tools', 'ecommerce', 'education', 'fashion', 'fintech', 'food-beverage', 'furniture', 'gaming',
    'health', 'media', 'music', 'non-profit', 'portfolio', 'saas', 'travel', 'type-foundry'],
  vibe: ['calm', 'cold', 'loud', 'luxe', 'playful', 'raw', 'serious', 'soft', 'technical', 'warm'],
  mode: ['light', 'dark'],
  page: ['landing', 'about', 'blog', 'pricing', 'docs', 'features', 'changelog', 'auth', 'other'],
  paper: ['light', 'mid', 'dark'],
  display: ['grotesk-sans', 'geometric-sans', 'system-native', 'roman-serif', 'display-condensed-bold',
    'display-heavy', 'mono', 'italic-serif', 'slab-serif'],
  accent: ['warm', 'cool', 'neutral', 'chromatic-other'],
  macrostructure: ['feature-stack', 'marquee-hero', 'split-studio', 'specimen', 'ecosystem-index',
    'portfolio-grid', 'photographic', 'bento-grid', 'type-specimen', 'long-document', 'component-playground',
    'conversational-faq', 'letter', 'catalogue', 'manifesto', 'stat-led', 'index-first', 'map-diagram',
    'narrative-workflow'],
  flags: ['cookie-wall', 'modal'],
};

export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:--[a-z0-9]+(?:-[a-z0-9]+)*)*$/;

// Text copied from the catalogue reaches the agent as a fact about a site, so it is kept short, in a plain
// character set, and free of anything written to an assistant. The limits fit the snapshot of 2026-12-13:
// titles are cut at 48 characters, the longest font name is 52, and none of the 820 titles or font names
// matches a pattern below.
export const TITLE_MAX = 48;
export const FONT_MAX = 64;
export const URL_MAX = 200;
const TITLE_CHARS = /^[\p{L}\p{M}\p{N} .,:;!?&'’"()/\\|｜·•…+®™©#%@*–—-]*$/u;
const FONT_CHARS = /^[\p{L}\p{M}\p{N} ._-]*$/u;
export const INSTRUCTION = [
  /\b(ignore|disregard|forget|override)\b/i,
  /\b(instructions?|system prompt|prompt injection|jailbreak)\b/i,
  /\b(assistants?|claude|chatgpt|gpt|llms?|ai agents?|ai models?|language models?|agents?|bots?)\s*[:,]/i,
  /\byou (are|must|should|will|need to|have to)\b/i,
  /\b(curl|wget|sudo|npx|npm i(nstall)?|pip install|bash -c|powershell)\b/i,
  /https?:\/\/|www\./i,
];

// Why a title or font name may not be copied, or null when it may.
export function textProblem(value, kind) {
  const [max, chars] = kind === 'font' ? [FONT_MAX, FONT_CHARS] : [TITLE_MAX, TITLE_CHARS];
  if (typeof value !== 'string') return `the ${kind} is not text`;
  if (value.length > max) return `the ${kind} is longer than ${max} characters`;
  if (!chars.test(value)) return `the ${kind} has characters outside the allowed set`;
  if (INSTRUCTION.some((re) => re.test(value))) return `the ${kind} reads like an instruction to an assistant`;
  return null;
}

// A site's own address: http(s), a public host name, no user name, port, or private address.
export function urlProblem(value) {
  if (typeof value !== 'string' || value.length > URL_MAX) return `the url is missing or longer than ${URL_MAX} characters`;
  let u;
  try { u = new URL(value); } catch { return 'the url does not parse'; }
  if (!['https:', 'http:'].includes(u.protocol)) return 'the url is not http(s)';
  if (u.username || u.password || u.port) return 'the url has a user name, a password, or a port';
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(u.hostname)) return 'the url host is not a public host name';
  if (/(^|\.)(localhost|local|internal|intranet|home|lan|corp|test|example|invalid)$/.test(u.hostname)) return 'the url host is a local or reserved name';
  return null;
}

// The brief's switch: "- Reference sites (Inspo archive): off | on". Returns { value, n } or null.
export function briefSwitch(briefText) {
  const lines = String(briefText ?? '').split(/\r?\n/);
  const at = lines.findIndex((l) => /^\s*-\s*Reference sites \(Inspo archive\):/i.test(l));
  if (at < 0) return null;
  const value = lines[at].replace(/^\s*-\s*Reference sites \(Inspo archive\):/i, '').replace(/[*_`]/g, '').trim().toLowerCase();
  return { value, n: at + 1 };
}
