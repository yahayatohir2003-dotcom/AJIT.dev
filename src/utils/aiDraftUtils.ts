import type { GeneratedDraft } from '../types/aiAssistant';
import { DEFAULT_ARTICLE_CATEGORIES, type ArticleFormPayload } from '../types/blog';
import { estimateReadingTime, slugify } from './articleFormat';

/**
 * Splices an AI-improved text replacement cleanly into the user's highlighted
 * range without rewriting the rest of the document.
 */
export function spliceSelectedText(
  fullText: string,
  selectionStart: number,
  selectionEnd: number,
  replacement: string
): string {
  const safeStart = Math.max(0, Math.min(selectionStart, fullText.length));
  const safeEnd = Math.max(safeStart, Math.min(selectionEnd, fullText.length));
  return fullText.slice(0, safeStart) + replacement + fullText.slice(safeEnd);
}

/**
 * Converts an AI-generated draft into an existing AJIT.dev ArticleFormPayload.
 * Always enforces status: 'draft' — AI-generated drafts are NEVER auto-published.
 */
export function buildDraftArticlePayload(
  draft: GeneratedDraft,
  authorName: string
): ArticleFormPayload {
  const cleanTitle = draft.title.trim() || 'Untitled AI Draft';
  const cleanContent = draft.content.trim();
  const cleanExcerpt = (draft.metaDescription || draft.excerpt || '').trim();
  const mergedTags = Array.from(
    new Set(
      [...draft.tags, ...draft.keywords]
        .map((t) => t.trim())
        .filter(Boolean)
    )
  ).slice(0, 10);

  return {
    title: cleanTitle,
    slug: slugify(cleanTitle) || `draft-${Date.now()}`,
    excerpt: cleanExcerpt,
    content: cleanContent,
    featured_image_url: null,
    featured_image_path: null,
    category: draft.category.trim() || DEFAULT_ARTICLE_CATEGORIES[0],
    tags: mergedTags,
    status: 'draft', // Strictly draft — human review required before publishing
    published_at: null,
    reading_time_minutes: estimateReadingTime(cleanContent),
    author_name: authorName,
  };
}
