export type ArticleStatus = 'draft' | 'published';

export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featured_image_url: string | null;
  featured_image_path: string | null;
  category: string;
  tags: string[];
  status: ArticleStatus;
  published_at: string | null;
  reading_time_minutes: number;
  author_name: string;
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ArticleFormPayload {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featured_image_url: string | null;
  featured_image_path: string | null;
  category: string;
  tags: string[];
  status: ArticleStatus;
  published_at: string | null;
  reading_time_minutes: number;
  author_name: string;
}

export const DEFAULT_ARTICLE_CATEGORIES = [
  'Software Engineering',
  'Backend Architecture',
  'Networking & IT',
  'Web Development',
  'Databases & Security',
  'Career & Reflections',
] as const;
