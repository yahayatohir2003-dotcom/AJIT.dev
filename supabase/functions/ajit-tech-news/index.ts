// Supabase Edge Function: ajit-tech-news
// Free-first, server-side RSS & Atom technology news research for AJIT.dev admins.
// Completely independent of Gemini API quota so research remains available anytime.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const FEED_TIMEOUT_MS = 7000;
const MAX_ITEMS_PER_FEED = 12;

interface FeedDefinition {
  publisher: string;
  url: string;
  categories: string[];
}

interface NewsItem {
  id: string;
  headline: string;
  publisher: string;
  publishedAt: string | null;
  description: string;
  sourceUrl: string;
  categories: string[];
}

interface FeedHealthEntry {
  publisher: string;
  url: string;
  ok: boolean;
  itemCount: number;
  error?: string;
}

// Verified public RSS & Atom feed registry across all 8 tech news categories
const VERIFIED_TECH_FEEDS: readonly FeedDefinition[] = [
  {
    publisher: 'Google Blog',
    url: 'https://blog.google/rss/',
    categories: ['Artificial Intelligence', 'Technology Business', 'Cloud Computing'],
  },
  {
    publisher: 'OpenAI News',
    url: 'https://openai.com/news/rss.xml',
    categories: ['Artificial Intelligence', 'Startups and Innovation'],
  },
  {
    publisher: 'Microsoft Official Blog',
    url: 'https://blogs.microsoft.com/feed/',
    categories: ['Artificial Intelligence', 'Cloud Computing', 'Technology Business'],
  },
  {
    publisher: 'GitHub Blog',
    url: 'https://github.blog/feed/',
    categories: ['Software Development', 'Artificial Intelligence', 'Cybersecurity'],
  },
  {
    publisher: 'Cloudflare Blog',
    url: 'https://blog.cloudflare.com/rss/',
    categories: ['Networking', 'Cybersecurity', 'Cloud Computing'],
  },
  {
    publisher: 'Cisco Blog',
    url: 'https://blogs.cisco.com/feed',
    categories: ['Networking', 'Cybersecurity', 'Cloud Computing'],
  },
  {
    publisher: 'AWS News Blog',
    url: 'https://aws.amazon.com/blogs/aws/feed/',
    categories: ['Cloud Computing', 'Software Development'],
  },
  {
    publisher: 'Krebs on Security',
    url: 'https://krebsonsecurity.com/feed/',
    categories: ['Cybersecurity'],
  },
  {
    publisher: 'BleepingComputer',
    url: 'https://www.bleepingcomputer.com/feed/',
    categories: ['Cybersecurity', 'Networking'],
  },
  {
    publisher: 'TechCrunch',
    url: 'https://techcrunch.com/feed/',
    categories: ['Startups and Innovation', 'Technology Business', 'Artificial Intelligence'],
  },
  {
    publisher: 'The Verge',
    url: 'https://www.theverge.com/rss/index.xml',
    categories: ['Mobile Technology', 'Technology Business', 'Artificial Intelligence'],
  },
  {
    publisher: 'Ars Technica',
    url: 'https://feeds.arstechnica.com/arstechnica/index',
    categories: ['Software Development', 'Cybersecurity', 'Technology Business'],
  },
  {
    publisher: 'Android Developers Blog',
    url: 'https://android-developers.googleblog.com/feeds/posts/default',
    categories: ['Mobile Technology', 'Software Development'],
  },
];

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function isValidHttpUrl(raw: string | undefined | null): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function normalizeUrlForDedup(raw: string): string {
  try {
    const parsed = new URL(raw.trim());
    for (const key of [
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_term',
      'utm_content',
      'ref',
      'source',
      'fbclid',
      'gclid',
    ]) {
      parsed.searchParams.delete(key);
    }
    parsed.hash = '';
    const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
    return `${parsed.hostname.toLowerCase()}${pathname}${parsed.search}`.toLowerCase();
  } catch {
    return raw.trim().toLowerCase();
  }
}

function normalizeHeadlineForDedup(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeXmlEntities(input: string): string {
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

function stripHtmlToText(input: string, maxLength = 340): string {
  const plain = decodeXmlEntities(input)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength - 1).trimEnd()}…`;
}

function normalizePublishedDate(raw: string | undefined | null): string | null {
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
    if (match?.[1]) return match[1].trim();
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

function parseFeedXml(xml: string, feed: FeedDefinition): NewsItem[] {
  const items: NewsItem[] = [];
  const isAtom = /<entry[\s>]/i.test(xml) && !/<item[\s>]/i.test(xml);
  const blockRegex = isAtom
    ? /<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi
    : /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi;

  let match: RegExpExecArray | null;
  while ((match = blockRegex.exec(xml)) !== null && items.length < MAX_ITEMS_PER_FEED) {
    const block = match[1];
    const headline = stripHtmlToText(extractTagContent(block, ['title']), 220);
    const rawUrl = isAtom
      ? extractAtomLink(block)
      : decodeXmlEntities(extractTagContent(block, ['link', 'guid']));

    if (!headline || !isValidHttpUrl(rawUrl)) continue;

    const rawDate = isAtom
      ? extractTagContent(block, ['published', 'updated'])
      : extractTagContent(block, ['pubDate', 'dc:date', 'published', 'updated']);
    const publishedAt = normalizePublishedDate(rawDate);

    const rawDesc = isAtom
      ? extractTagContent(block, ['summary', 'content'])
      : extractTagContent(block, ['description', 'content:encoded', 'summary']);
    const description = stripHtmlToText(rawDesc, 340);

    items.push({
      id: normalizeUrlForDedup(rawUrl),
      headline,
      publisher: feed.publisher,
      publishedAt,
      description,
      sourceUrl: rawUrl.trim(),
      categories: [...feed.categories],
    });
  }

  return items;
}

function deduplicateNewsItems(items: NewsItem[]): NewsItem[] {
  const byUrl = new Map<string, NewsItem>();
  const seenHeadlines = new Set<string>();
  const result: NewsItem[] = [];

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
      existing.categories = Array.from(new Set([...existing.categories, ...item.categories]));
      if (!existing.description && item.description) existing.description = item.description;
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

async function fetchSingleFeed(
  feed: FeedDefinition
): Promise<{ items: NewsItem[]; health: FeedHealthEntry }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FEED_TIMEOUT_MS);

  try {
    const response = await fetch(feed.url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'User-Agent': 'AJIT.dev-NewsResearch/1.0 (+https://ajit.dev)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9',
      },
    });

    if (!response.ok) {
      return {
        items: [],
        health: {
          publisher: feed.publisher,
          url: feed.url,
          ok: false,
          itemCount: 0,
          error: `HTTP ${response.status}`,
        },
      };
    }

    const xml = await response.text();
    if (!xml || (!xml.includes('<item') && !xml.includes('<entry'))) {
      return {
        items: [],
        health: {
          publisher: feed.publisher,
          url: feed.url,
          ok: false,
          itemCount: 0,
          error: 'Unrecognized feed format',
        },
      };
    }

    const parsed = parseFeedXml(xml, feed);
    return {
      items: parsed,
      health: {
        publisher: feed.publisher,
        url: feed.url,
        ok: true,
        itemCount: parsed.length,
      },
    };
  } catch (err: unknown) {
    const isAbort =
      err instanceof DOMException && err.name === 'AbortError';
    return {
      items: [],
      health: {
        publisher: feed.publisher,
        url: feed.url,
        ok: false,
        itemCount: 0,
        error: isAbort ? 'Request timed out' : 'Feed unreachable',
      },
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, message: 'Method not allowed.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ ok: false, message: 'Server configuration error.' }, 500);
  }

  // 1. Strict Administrator Authentication & Authorization
  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return jsonResponse({ ok: false, message: 'Authentication required.' }, 401);
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const {
    data: { user },
    error: authError,
  } = await supabaseAdmin.auth.getUser(token);

  if (authError || !user) {
    return jsonResponse({ ok: false, message: 'Invalid or expired session.' }, 401);
  }

  const { data: adminRecord } = await supabaseAdmin
    .from('admin_users')
    .select('user_id')
    .eq('user_id', user.id)
    .eq('role', 'admin')
    .maybeSingle();

  if (!adminRecord) {
    return jsonResponse(
      { ok: false, message: 'Forbidden: administrator access required.' },
      403
    );
  }

  // 2. Parse optional filter parameters
  let category = 'All';
  let keyword = '';
  let dateRange = '7d';

  try {
    const body = await req.json().catch(() => ({}));
    if (typeof body?.category === 'string' && body.category.trim()) {
      category = body.category.trim();
    }
    if (typeof body?.keyword === 'string') {
      keyword = body.keyword.trim().slice(0, 120);
    }
    if (
      typeof body?.dateRange === 'string' &&
      ['24h', '7d', '30d', 'all'].includes(body.dateRange)
    ) {
      dateRange = body.dateRange;
    }
  } catch {
    // Use defaults
  }

  // Only fetch feeds matching the requested category (or all feeds for 'All')
  const selectedFeeds =
    category === 'All'
      ? VERIFIED_TECH_FEEDS
      : VERIFIED_TECH_FEEDS.filter((f) => f.categories.includes(category));

  const feedsToFetch = selectedFeeds.length > 0 ? selectedFeeds : VERIFIED_TECH_FEEDS;
  const researchedAt = new Date().toISOString();

  // 3. Fetch feeds concurrently with graceful per-feed error isolation
  const results = await Promise.all(feedsToFetch.map((feed) => fetchSingleFeed(feed)));
  const rawItems = results.flatMap((r) => r.items);
  const healthList = results.map((r) => r.health);
  const succeeded = healthList.filter((h) => h.ok).length;
  const failed = healthList.length - succeeded;

  const deduplicated = deduplicateNewsItems(rawItems);

  // 4. Apply category, keyword, and publication date filters
  const nowMs = Date.now();
  const rangeMs: Record<string, number> = {
    '24h': 24 * 60 * 60 * 1000,
    '7d': 7 * 24 * 60 * 60 * 1000,
    '30d': 30 * 24 * 60 * 60 * 1000,
  };
  const maxAgeMs = rangeMs[dateRange];
  const kwLower = keyword.toLowerCase();

  const filtered = deduplicated.filter((item) => {
    if (category !== 'All' && !item.categories.includes(category)) {
      return false;
    }
    if (maxAgeMs && item.publishedAt) {
      const itemMs = new Date(item.publishedAt).getTime();
      if (nowMs - itemMs > maxAgeMs) return false;
    }
    if (kwLower) {
      const hay = `${item.headline} ${item.description} ${item.publisher}`.toLowerCase();
      if (!hay.includes(kwLower)) return false;
    }
    return true;
  });

  return jsonResponse({
    ok: true,
    researchedAt,
    items: filtered.slice(0, 60),
    totalBeforeFilter: deduplicated.length,
    feedHealth: {
      total: healthList.length,
      succeeded,
      failed,
      feeds: healthList,
    },
  });
});
