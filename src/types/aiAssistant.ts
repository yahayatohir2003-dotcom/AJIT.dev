export type AiAssistantMode = 'article' | 'tutorial' | 'news';

export type WritingTone =
  | 'Professional & Authoritative'
  | 'Clear & Educational'
  | 'Conversational & Practical'
  | 'Technical Deep-Dive'
  | 'Journalistic & Objective';

export type ArticleLength = 'short' | 'medium' | 'long';

export type TutorialDomain =
  | 'Programming'
  | 'Web Development'
  | 'Cybersecurity'
  | 'Networking'
  | 'Artificial Intelligence'
  | 'Software Engineering'
  | 'Database Management'
  | 'IT Support & Troubleshooting';

export type NewsCategory =
  | 'All'
  | 'Artificial Intelligence'
  | 'Cybersecurity'
  | 'Software Development'
  | 'Networking'
  | 'Technology Business'
  | 'Cloud Computing'
  | 'Mobile Technology'
  | 'Startups and Innovation';

export type NewsDateRange = '24h' | '7d' | '30d' | 'all';

export type AiEditAction =
  | 'improve_writing'
  | 'rewrite'
  | 'expand_content'
  | 'shorten_content'
  | 'fix_grammar'
  | 'make_professional'
  | 'simplify_language'
  | 'improve_introduction'
  | 'generate_conclusion'
  | 'generate_seo_title'
  | 'generate_meta_description'
  | 'suggest_keywords'
  | 'generate_tags';

export interface NewsItem {
  id: string;
  headline: string;
  publisher: string;
  publishedAt: string | null;
  description: string;
  sourceUrl: string;
  categories: string[];
}

export interface FeedHealthEntry {
  publisher: string;
  url: string;
  ok: boolean;
  itemCount: number;
  error?: string;
}

export interface TechNewsResponse {
  ok: boolean;
  researchedAt: string;
  items: NewsItem[];
  totalBeforeFilter: number;
  feedHealth: {
    total: number;
    succeeded: number;
    failed: number;
    feeds: FeedHealthEntry[];
  };
  message?: string;
}

export interface GeneratedDraft {
  title: string;
  excerpt: string;
  metaDescription: string;
  content: string;
  keywords: string[];
  tags: string[];
  category: string;
  model: string;
  mode: AiAssistantMode;
  insufficientSourceWarning?: string | null;
  sources?: NewsItem[];
  researchedAt?: string | null;
}

export interface AiWriterResponse {
  ok: boolean;
  quotaExceeded?: boolean;
  rateLimited?: boolean;
  configured?: boolean;
  retryAfterSeconds?: number;
  model?: string;
  draft?: {
    title: string;
    excerpt: string;
    metaDescription: string;
    content: string;
    keywords: string[];
    tags: string[];
    category: string;
    insufficientSourceWarning?: string | null;
  };
  editResult?: {
    action: AiEditAction;
    target: 'selection' | 'content' | 'title' | 'meta_description' | 'keywords' | 'tags';
    text?: string;
    items?: string[];
  };
  usage?: {
    minuteRemaining: number;
    dailyRemaining: number;
  };
  message?: string;
}

export const WRITING_TONES: readonly WritingTone[] = [
  'Professional & Authoritative',
  'Clear & Educational',
  'Conversational & Practical',
  'Technical Deep-Dive',
  'Journalistic & Objective',
];

export const TUTORIAL_DOMAINS: readonly TutorialDomain[] = [
  'Programming',
  'Web Development',
  'Cybersecurity',
  'Networking',
  'Artificial Intelligence',
  'Software Engineering',
  'Database Management',
  'IT Support & Troubleshooting',
];

export const NEWS_CATEGORIES: readonly NewsCategory[] = [
  'All',
  'Artificial Intelligence',
  'Cybersecurity',
  'Software Development',
  'Networking',
  'Technology Business',
  'Cloud Computing',
  'Mobile Technology',
  'Startups and Innovation',
];

export const AI_EDIT_ACTIONS: ReadonlyArray<{
  id: AiEditAction;
  label: string;
  group: 'text' | 'structure' | 'seo';
  supportsSelection: boolean;
}> = [
  { id: 'improve_writing', label: 'Improve Writing', group: 'text', supportsSelection: true },
  { id: 'rewrite', label: 'Rewrite', group: 'text', supportsSelection: true },
  { id: 'expand_content', label: 'Expand Content', group: 'text', supportsSelection: true },
  { id: 'shorten_content', label: 'Shorten Content', group: 'text', supportsSelection: true },
  { id: 'fix_grammar', label: 'Fix Grammar', group: 'text', supportsSelection: true },
  { id: 'make_professional', label: 'Make More Professional', group: 'text', supportsSelection: true },
  { id: 'simplify_language', label: 'Simplify Language', group: 'text', supportsSelection: true },
  { id: 'improve_introduction', label: 'Improve Introduction', group: 'structure', supportsSelection: false },
  { id: 'generate_conclusion', label: 'Generate Conclusion', group: 'structure', supportsSelection: false },
  { id: 'generate_seo_title', label: 'Generate SEO Title', group: 'seo', supportsSelection: false },
  { id: 'generate_meta_description', label: 'Generate Meta Description', group: 'seo', supportsSelection: false },
  { id: 'suggest_keywords', label: 'Suggest Keywords', group: 'seo', supportsSelection: false },
  { id: 'generate_tags', label: 'Generate Tags', group: 'seo', supportsSelection: false },
];
