import type { NewsItem } from '../types/aiAssistant';

export function isValidHttpUrl(raw: string | undefined | null): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeUrlForDedup(raw: string): string {
  try {
    const parsed = new URL(raw.trim());
    const removeParams = [
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_term',
      'utm_content',
      'ref',
      'source',
      'fbclid',
      'gclid',
    ];
    for (const key of removeParams) {
      parsed.searchParams.delete(key);
    }
    parsed.hash = '';
    const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
    return `${parsed.hostname.toLowerCase()}${pathname}${parsed.search}`.toLowerCase();
  } catch {
    return raw.trim().toLowerCase();
  }
}

export function normalizeHeadlineForDedup(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec: string) =>
      String.fromCodePoint(parseInt(dec, 10))
    );
}

export function stripHtmlToText(input: string, maxLength = 320): string {
  const decoded = decodeXmlEntities(input);
  const plain = decoded
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength - 1).trimEnd()}…`;
}

export function normalizePublishedDate(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const cleaned = decodeXmlEntities(raw).trim();
  if (!cleaned) return null;
  const parsed = new Date(cleaned);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

function extractTagContent(block: string, tagNames: string[]): string {
  for (const tag of tagNames) {
    const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i');
    const match = block.match(regex);
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  return '';
}

function extractAtomLink(block: string): string {
  const altMatch = block.match(
    /<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i
  );
  if (altMatch?.[1]) return decodeXmlEntities(altMatch[1].trim());

  const hrefMatch = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (hrefMatch?.[1]) return decodeXmlEntities(hrefMatch[1].trim());

  return decodeXmlEntities(extractTagContent(block, ['link']));
}

/**
 * Parses both RSS 2.0 (<item>) and Atom (<entry>) XML feeds into normalized NewsItem records.
 * Never fabricates URLs, headlines, publishers, or publication dates.
 */
export function parseFeedXml(
  xml: string,
  meta: { publisher: string; categories: string[] }
): NewsItem[] {
  const items: NewsItem[] = [];
  const isAtom = /<entry[\s>]/i.test(xml) && !/<item[\s>]/i.test(xml);
  const blockRegex = isAtom
    ? /<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi
    : /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi;

  let match: RegExpExecArray | null;
  while ((match = blockRegex.exec(xml)) !== null) {
    const block = match[1];
    const rawTitle = extractTagContent(block, ['title']);
    const headline = stripHtmlToText(rawTitle, 220);

    const rawUrl = isAtom
      ? extractAtomLink(block)
      : decodeXmlEntities(extractTagContent(block, ['link', 'guid']));

    if (!headline || !isValidHttpUrl(rawUrl)) {
      continue;
    }

    const rawDate = isAtom
      ? extractTagContent(block, ['published', 'updated'])
      : extractTagContent(block, ['pubDate', 'dc:date', 'published', 'updated']);
    const publishedAt = normalizePublishedDate(rawDate);

    const rawDescription = isAtom
      ? extractTagContent(block, ['summary', 'content'])
      : extractTagContent(block, ['description', 'content:encoded', 'summary']);
    const description = stripHtmlToText(rawDescription, 340);

    const canonicalKey = normalizeUrlForDedup(rawUrl);

    items.push({
      id: canonicalKey,
      headline,
      publisher: meta.publisher,
      publishedAt,
      description,
      sourceUrl: rawUrl.trim(),
      categories: [...meta.categories],
    });
  }

  return items;
}

/**
 * Deduplicates news items by normalized canonical URL and normalized headline,
 * keeping the most recently dated record with the richest description.
 */
export function deduplicateNewsItems(items: NewsItem[]): NewsItem[] {
  const byUrl = new Map<string, NewsItem>();
  const seenHeadlines = new Set<string>();
  const result: NewsItem[] = [];

  // Sort newest first so first encountered item is the latest
  const sorted = [...items].sort((a, b) => {
    const ta = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const tb = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return tb - ta;
  });

  for (const item of sorted) {
    const urlKey = normalizeUrlForDedup(item.sourceUrl);
    const headlineKey = normalizeHeadlineForDedup(item.headline);

    if (byUrl.has(urlKey)) {
      const existing = byUrl.get(urlKey)!;
      const mergedCategories = Array.from(
        new Set([...existing.categories, ...item.categories])
      );
      existing.categories = mergedCategories;
      if (!existing.description && item.description) {
        existing.description = item.description;
      }
      continue;
    }

    if (headlineKey.length >= 16 && seenHeadlines.has(headlineKey)) {
      continue;
    }

    byUrl.set(urlKey, { ...item });
    seenHeadlines.add(headlineKey);
    result.push(byUrl.get(urlKey)!);
  }

  return result;
}
