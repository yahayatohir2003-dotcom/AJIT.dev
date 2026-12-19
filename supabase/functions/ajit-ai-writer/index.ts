// Supabase Edge Function: ajit-ai-writer
// Secure Google Gemini API writing, tutorial, grounded tech news synthesis, and editing assistant
// restricted exclusively to authenticated AJIT.dev administrators.
//
// Required Supabase Edge Function Secrets (NEVER expose in frontend or VITE_*):
//   GEMINI_API_KEY       (from Google AI Studio — free tier supported)
// Optional Secrets:
//   GEMINI_MODEL         (defaults to "gemini-3.5-flash-lite"; deprecated legacy models are ignored)
//   AI_MAX_PER_MINUTE    (defaults to 8)
//   AI_MAX_PER_DAY       (defaults to 40)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const DEPRECATED_MODELS = new Set([
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-1.5-flash',
  'gemini-1.5-pro',
]);
const DEFAULT_MAX_PER_MINUTE = 8;
const DEFAULT_MAX_PER_DAY = 40;

function resolveGeminiModel(rawEnvModel: string | undefined): string {
  const cleaned = (rawEnvModel ?? '').trim().replace(/^models\//i, '');
  if (!cleaned || DEPRECATED_MODELS.has(cleaned.toLowerCase())) {
    return DEFAULT_MODEL;
  }
  return cleaned;
}

interface NewsSourceInput {
  headline: string;
  publisher: string;
  publishedAt: string | null;
  description: string;
  sourceUrl: string;
  categories?: string[];
}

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

function sanitizeString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeStringArray(val: unknown, maxItems = 10): string[] {
  if (!Array.isArray(val)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of val) {
    if (typeof entry !== 'string') continue;
    const clean = entry.trim().slice(0, 60);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
      if (out.length >= maxItems) break;
    }
  }
  return out;
}

function formatReadableDate(iso: string | null | undefined): string {
  if (!iso) return 'Publication date not listed in feed';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Publication date not listed in feed';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d);
}

/**
 * Programmatically appends verified, clickable source references to generated news
 * articles so the model can never invent, omit, or alter original source URLs.
 */
function ensureVerifiedReferencesSection(
  markdown: string,
  sources: NewsSourceInput[],
  researchedAt: string
): string {
  // Remove any model-generated trailing Sources/References block so we replace with verified URLs
  const cleaned = markdown
    .replace(/\n##\s+(?:Sources(?:\s*&\s*|\s+and\s+)References|References|Sources)[\s\S]*$/i, '')
    .trimEnd();

  const researchDateLabel = formatReadableDate(researchedAt);
  const bulletLines = sources.map((src) => {
    const safeHeadline = src.headline.replace(/[[\]]/g, '');
    const safePublisher = src.publisher.replace(/[[\]]/g, '');
    const pubDate = formatReadableDate(src.publishedAt);
    return `- [${safeHeadline}](${src.sourceUrl}) — **${safePublisher}** *(Published: ${pubDate})*`;
  });

  return [
    cleaned,
    '',
    '## Sources & References',
    '',
    `*Research performed on ${researchDateLabel} using verified public RSS/Atom feeds.*`,
    '',
    ...bulletLines,
  ].join('\n');
}

function parseJsonFromGemini(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(unfenced) as Record<string, unknown>;
}

async function callGeminiJson(params: {
  apiKey: string;
  model: string;
  systemInstruction: string;
  userPrompt: string;
}): Promise<
  | { ok: true; parsed: Record<string, unknown> }
  | { ok: false; quotaExceeded?: boolean; message: string }
> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    params.model
  )}:generateContent`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  try {
    // Gemini 3.5 Flash-Lite: omit legacy sampling parameters (temperature/topP/topK)
    // and request structured JSON via generationConfig.responseMimeType.
    const response = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': params.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: params.systemInstruction }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: params.userPrompt }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      }),
    });

    const payload = await response.json().catch(() => ({}));

    if (response.status === 429) {
      return {
        ok: false,
        quotaExceeded: true,
        message:
          'Google Gemini free-tier quota or rate limit was reached. Please wait a minute and retry later—RSS technology news research remains available without Gemini.',
      };
    }

    if (!response.ok) {
      const apiErrMsg =
        typeof payload?.error?.message === 'string'
          ? payload.error.message
          : `Gemini API returned HTTP ${response.status}.`;
      const isQuota =
        /quota|resource_exhausted|rate limit/i.test(apiErrMsg);
      return {
        ok: false,
        quotaExceeded: isQuota,
        message: isQuota
          ? 'Google Gemini free-tier quota was exceeded. Please try again later—RSS news browsing still works normally.'
          : `Gemini API error: ${apiErrMsg}`,
      };
    }

    const parts: Array<{ text?: string; thought?: boolean }> =
      payload?.candidates?.[0]?.content?.parts ?? [];
    const candidateText = parts
      .filter((p) => !p.thought && typeof p.text === 'string')
      .map((p) => p.text ?? '')
      .join('');

    if (!candidateText.trim()) {
      return {
        ok: false,
        message:
          'Gemini returned an empty response (the request may have been filtered). Please refine your instructions and retry.',
      };
    }

    try {
      const parsed = parseJsonFromGemini(candidateText);
      return { ok: true, parsed };
    } catch {
      return {
        ok: false,
        message: 'Gemini returned an unexpected format. Please retry the request.',
      };
    }
  } catch (err: unknown) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    return {
      ok: false,
      message: isAbort
        ? 'The Gemini request timed out. Please try a shorter prompt or retry.'
        : 'Unable to reach Google Gemini API right now. Please try again.',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

const LENGTH_GUIDANCE: Record<string, string> = {
  short: '600–850 words (concise, focused, high-signal)',
  medium: '1000–1400 words (thorough, practical, well-structured)',
  long: '1600–2200 words (comprehensive deep-dive with concrete examples)',
};

const EDIT_ACTION_INSTRUCTIONS: Record<
  string,
  {
    target: 'selection' | 'content' | 'title' | 'meta_description' | 'keywords' | 'tags';
    instruction: string;
  }
> = {
  improve_writing: {
    target: 'content',
    instruction:
      'Improve clarity, flow, precision, and readability while preserving all facts, Markdown structure, and verified links.',
  },
  rewrite: {
    target: 'content',
    instruction:
      'Rewrite the text cleanly with fresh phrasing and strong engineering clarity while preserving all factual claims and verified links.',
  },
  expand_content: {
    target: 'content',
    instruction:
      'Expand with deeper technical explanation, practical context, and clearer transitions without inventing false facts or unverified quotes.',
  },
  shorten_content: {
    target: 'content',
    instruction:
      'Tighten and shorten the text by removing fluff and redundancy while preserving all core insights, code formatting, and verified links.',
  },
  fix_grammar: {
    target: 'content',
    instruction:
      'Fix grammar, spelling, punctuation, and awkward phrasing with minimal changes to voice, structure, and meaning.',
  },
  make_professional: {
    target: 'content',
    instruction:
      'Elevate the tone to be crisp, executive, and technically authoritative, matching senior software engineering publications.',
  },
  simplify_language: {
    target: 'content',
    instruction:
      'Simplify dense jargon and long sentences into clear, approachable prose without losing technical accuracy.',
  },
  improve_introduction: {
    target: 'content',
    instruction:
      'Improve ONLY the opening introduction section of the Markdown article to hook readers cleanly and set clear expectations, keeping the rest of the article intact.',
  },
  generate_conclusion: {
    target: 'content',
    instruction:
      'Add or replace ONLY the concluding section (`## Conclusion`) at the end of the Markdown article with a sharp, actionable summary, keeping the rest of the article intact.',
  },
  generate_seo_title: {
    target: 'title',
    instruction:
      'Generate one compelling, accurate, SEO-friendly article title (under 68 characters) based on the draft. Return JSON: { "text": "..." }.',
  },
  generate_meta_description: {
    target: 'meta_description',
    instruction:
      'Generate one crisp SEO meta description (135–160 characters) summarizing the draft accurately. Return JSON: { "text": "..." }.',
  },
  suggest_keywords: {
    target: 'keywords',
    instruction:
      'Suggest 5 to 8 relevant SEO keywords/keyphrases based on the draft. Return JSON: { "items": ["keyword 1", "..."] }.',
  },
  generate_tags: {
    target: 'tags',
    instruction:
      'Suggest 4 to 6 concise blog tags (1–3 words each) suitable for AJIT.dev Insights. Return JSON: { "items": ["tag1", "..."] }.',
  },
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, message: 'Method not allowed.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const geminiApiKey = (Deno.env.get('GEMINI_API_KEY') ?? '').trim();
  const model = resolveGeminiModel(Deno.env.get('GEMINI_MODEL'));
  const maxPerMinute = Number(Deno.env.get('AI_MAX_PER_MINUTE')) || DEFAULT_MAX_PER_MINUTE;
  const maxPerDay = Number(Deno.env.get('AI_MAX_PER_DAY')) || DEFAULT_MAX_PER_DAY;

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ ok: false, message: 'Server Supabase configuration missing.' }, 500);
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

  // 2. Verify GEMINI_API_KEY secret (never fabricate or fallback to paid providers)
  if (!geminiApiKey) {
    return jsonResponse({
      ok: false,
      configured: false,
      message:
        'GEMINI_API_KEY is not configured in Supabase Edge Function secrets. Set it via `supabase secrets set GEMINI_API_KEY=your_key` and redeploy `ajit-ai-writer`.',
    });
  }

  // 3. Parse & validate request body
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, message: 'Invalid JSON request payload.' }, 400);
  }

  const action = sanitizeString(body.action, 40);
  if (!['write_article', 'create_tutorial', 'generate_news', 'edit_draft'].includes(action)) {
    return jsonResponse({ ok: false, message: 'Unsupported AI assistant action.' }, 400);
  }

  // 4. Per-admin sliding-window rate-limit check (cost & free-tier protection)
  let minuteCount = 0;
  let dayCount = 0;
  try {
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000).toISOString();
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const [{ count: mCount }, { count: dCount }] = await Promise.all([
      supabaseAdmin
        .from('ai_assistant_requests')
        .select('id', { count: 'exact', head: true })
        .eq('admin_user_id', user.id)
        .gte('created_at', oneMinuteAgo),
      supabaseAdmin
        .from('ai_assistant_requests')
        .select('id', { count: 'exact', head: true })
        .eq('admin_user_id', user.id)
        .gte('created_at', oneDayAgo),
    ]);

    minuteCount = mCount ?? 0;
    dayCount = dCount ?? 0;

    if (minuteCount >= maxPerMinute) {
      return jsonResponse({
        ok: false,
        rateLimited: true,
        retryAfterSeconds: 60,
        message: `Per-minute limit reached (${maxPerMinute} AI requests/min) to protect your Gemini free tier. Please wait a moment and try again.`,
      });
    }

    if (dayCount >= maxPerDay) {
      return jsonResponse({
        ok: false,
        rateLimited: true,
        quotaExceeded: true,
        message: `Daily admin AI limit reached (${maxPerDay} requests/24h) to keep usage within the free tier. RSS news research remains available.`,
      });
    }
  } catch {
    // Allow execution if optional ai_assistant_requests table has not been migrated yet
  }

  const logUsage = async (status: 'ok' | 'rate_limited' | 'quota_exceeded' | 'error') => {
    try {
      await supabaseAdmin.from('ai_assistant_requests').insert({
        admin_user_id: user.id,
        action_type: action,
        model,
        status,
      });
    } catch {
      // Non-fatal if usage table not yet created
    }
  };

  // 5. Build prompts per action
  const baseSystem =
    'You are the editorial AI writing assistant for AJIT.dev Insights, the personal technology blog of Muhammad Tohir (Information Technology Graduate, Full Stack Developer & IT Professional). Write clean, accurate, practical, well-structured Markdown articles without fluff, filler clichés, or fabricated claims. Always respond with valid JSON matching the exact requested schema.';

  if (action === 'write_article') {
    const topic = sanitizeString(body.topic, 240);
    const instructions = sanitizeString(body.instructions, 2000);
    const audience = sanitizeString(body.audience, 160) || 'Developers and IT professionals';
    const tone = sanitizeString(body.tone, 80) || 'Professional & Authoritative';
    const lengthKey = sanitizeString(body.length, 20) || 'medium';
    const keywords = sanitizeString(body.keywords, 300);

    if (topic.length < 3) {
      return jsonResponse({ ok: false, message: 'Please provide an article topic or title.' }, 400);
    }

    const prompt = [
      `Write a complete technical/technology blog article for AJIT.dev Insights.`,
      `Topic/Title: ${topic}`,
      instructions ? `Brief / Instructions: ${instructions}` : '',
      `Target Audience: ${audience}`,
      `Writing Tone: ${tone}`,
      `Target Length: ${LENGTH_GUIDANCE[lengthKey] || LENGTH_GUIDANCE.medium}`,
      keywords ? `Optional Keywords to integrate naturally: ${keywords}` : '',
      '',
      'Structure the Markdown content with:',
      '- Engaging opening introduction (do NOT repeat the H1 title at the top of content)',
      '- Clear logical ## headings and ### subheadings',
      '- Practical explanations, concrete scenarios, and formatted code blocks where helpful',
      '- A crisp ## Conclusion section',
      '',
      'Return strict JSON with this exact shape:',
      '{',
      '  "title": "SEO-friendly title (<= 70 chars)",',
      '  "metaDescription": "Compelling meta description (135-160 chars)",',
      '  "excerpt": "Concise 1-2 sentence card excerpt",',
      '  "category": "One of: Software Engineering, Backend Architecture, Networking & IT, Web Development, Databases & Security, Career & Reflections",',
      '  "keywords": ["5-8 SEO keywords"],',
      '  "tags": ["4-6 concise blog tags"],',
      '  "content": "Full Markdown article body"',
      '}',
    ]
      .filter(Boolean)
      .join('\n');

    const res = await callGeminiJson({
      apiKey: geminiApiKey,
      model,
      systemInstruction: baseSystem,
      userPrompt: prompt,
    });

    if (!res.ok) {
      await logUsage(res.quotaExceeded ? 'quota_exceeded' : 'error');
      return jsonResponse({
        ok: false,
        quotaExceeded: res.quotaExceeded,
        message: res.message,
      });
    }

    await logUsage('ok');
    const p = res.parsed;
    return jsonResponse({
      ok: true,
      model,
      draft: {
        title: sanitizeString(p.title, 140) || topic,
        metaDescription: sanitizeString(p.metaDescription, 240),
        excerpt: sanitizeString(p.excerpt, 320) || sanitizeString(p.metaDescription, 240),
        category: sanitizeString(p.category, 60) || 'Software Engineering',
        keywords: sanitizeStringArray(p.keywords, 10),
        tags: sanitizeStringArray(p.tags, 8),
        content: typeof p.content === 'string' ? p.content.trim() : '',
      },
      usage: {
        minuteRemaining: Math.max(0, maxPerMinute - minuteCount - 1),
        dailyRemaining: Math.max(0, maxPerDay - dayCount - 1),
      },
    });
  }

  if (action === 'create_tutorial') {
    const topic = sanitizeString(body.topic, 240);
    const domain = sanitizeString(body.domain, 80) || 'Software Engineering';
    const skillLevel = sanitizeString(body.skillLevel, 40) || 'Intermediate';
    const instructions = sanitizeString(body.instructions, 2000);
    const keywords = sanitizeString(body.keywords, 300);

    if (topic.length < 3) {
      return jsonResponse({ ok: false, message: 'Please provide a tutorial topic.' }, 400);
    }

    const prompt = [
      `Create a detailed, accurate, hands-on technical tutorial for AJIT.dev Insights.`,
      `Tutorial Topic: ${topic}`,
      `Technical Domain: ${domain}`,
      `Reader Level: ${skillLevel}`,
      instructions ? `Specific Focus / Instructions: ${instructions}` : '',
      keywords ? `Optional Keywords: ${keywords}` : '',
      '',
      'The Markdown tutorial body MUST include these clearly titled sections (do NOT repeat the H1 title at top):',
      '- Brief opening overview',
      '- ## Learning Objectives (bulleted)',
      '- ## Prerequisites',
      '- ## Required Tools',
      '- ## Step-by-Step Implementation (numbered steps with coherent, properly fenced code blocks or commands where relevant)',
      '- ## Expected Results',
      '- ## Common Errors & Troubleshooting',
      '- ## Conclusion',
      '',
      'Return strict JSON with this exact shape:',
      '{',
      '  "title": "Clear tutorial title",',
      '  "metaDescription": "135-160 character SEO meta description",',
      '  "excerpt": "Concise 1-2 sentence excerpt",',
      '  "category": "Best matching AJIT.dev category",',
      '  "keywords": ["5-8 SEO keywords"],',
      '  "tags": ["4-6 concise tags"],',
      '  "content": "Full Markdown tutorial"',
      '}',
    ]
      .filter(Boolean)
      .join('\n');

    const res = await callGeminiJson({
      apiKey: geminiApiKey,
      model,
      systemInstruction: baseSystem,
      userPrompt: prompt,
    });

    if (!res.ok) {
      await logUsage(res.quotaExceeded ? 'quota_exceeded' : 'error');
      return jsonResponse({
        ok: false,
        quotaExceeded: res.quotaExceeded,
        message: res.message,
      });
    }

    await logUsage('ok');
    const p = res.parsed;
    return jsonResponse({
      ok: true,
      model,
      draft: {
        title: sanitizeString(p.title, 140) || topic,
        metaDescription: sanitizeString(p.metaDescription, 240),
        excerpt: sanitizeString(p.excerpt, 320) || sanitizeString(p.metaDescription, 240),
        category: sanitizeString(p.category, 60) || domain,
        keywords: sanitizeStringArray(p.keywords, 10),
        tags: sanitizeStringArray(p.tags, 8),
        content: typeof p.content === 'string' ? p.content.trim() : '',
      },
      usage: {
        minuteRemaining: Math.max(0, maxPerMinute - minuteCount - 1),
        dailyRemaining: Math.max(0, maxPerDay - dayCount - 1),
      },
    });
  }

  if (action === 'generate_news') {
    const rawSources = Array.isArray(body.sources) ? body.sources : [];
    const validSources: NewsSourceInput[] = rawSources
      .slice(0, 6)
      .map((s) => {
        const obj = (s ?? {}) as Record<string, unknown>;
        return {
          headline: sanitizeString(obj.headline, 240),
          publisher: sanitizeString(obj.publisher, 100),
          publishedAt: typeof obj.publishedAt === 'string' ? obj.publishedAt : null,
          description: sanitizeString(obj.description, 800),
          sourceUrl: sanitizeString(obj.sourceUrl, 500),
          categories: sanitizeStringArray(obj.categories, 4),
        };
      })
      .filter((s) => s.headline.length > 0 && s.publisher.length > 0 && isValidHttpUrl(s.sourceUrl));

    if (validSources.length === 0) {
      return jsonResponse(
        {
          ok: false,
          message: 'Please select at least one valid retrieved news story before generating.',
        },
        400
      );
    }

    const angle = sanitizeString(body.instructions, 800);
    const tone = sanitizeString(body.tone, 80) || 'Journalistic & Objective';
    const researchedAt =
      sanitizeString(body.researchedAt, 60) || new Date().toISOString();

    const sourceBlock = validSources
      .map(
        (s, idx) =>
          `SOURCE ${idx + 1}:\n` +
          `- Headline: ${s.headline}\n` +
          `- Publisher: ${s.publisher}\n` +
          `- Published Date: ${formatReadableDate(s.publishedAt)}\n` +
          `- URL: ${s.sourceUrl}\n` +
          `- Feed Excerpt: ${s.description || '(No excerpt provided in RSS feed)'}`
      )
      .join('\n\n');

    const newsPrompt = [
      `Generate a grounded, journalistic technology news article based STRICTLY on the retrieved RSS/Atom sources below.`,
      `Research Date: ${formatReadableDate(researchedAt)}`,
      `Tone: ${tone}`,
      angle ? `Editorial Focus / Angle: ${angle}` : '',
      '',
      'CRITICAL GROUNDING RULES (NON-NEGOTIABLE):',
      '1. Rely ONLY on the confirmed facts present in the source records below.',
      '2. NEVER invent quotes, statistics, pricing numbers, release dates, company statements, or technical claims not present in the sources.',
      '3. NEVER invent or modify URLs. Do NOT cite any external source not listed below.',
      '4. Clearly separate confirmed reported facts from analysis/implications using explicit subheadings (e.g., "## What Happened", "## Background & Context", "## Why It Matters & Potential Implications").',
      '5. If the feed excerpts are brief and do not contain enough verified detail for deep technical reporting, honestly set "insufficientSourceWarning" explaining what details the admin should review directly at the original source links before publishing.',
      '',
      'RETRIEVED SOURCES:',
      sourceBlock,
      '',
      'Return strict JSON with this exact shape:',
      '{',
      '  "title": "Clear, accurate news headline",',
      '  "metaDescription": "135-160 character SEO meta description",',
      '  "excerpt": "Concise 1-2 sentence summary",',
      '  "category": "Primary technology category",',
      '  "keywords": ["5-8 relevant keywords"],',
      '  "tags": ["4-6 concise tags"],',
      '  "insufficientSourceWarning": "Null if sources had solid detail, OR a clear warning string telling the editor what to verify directly at the original links",',
      '  "content": "Full Markdown news article body (excluding H1 title; verified Sources & References will be appended automatically)"',
      '}',
    ]
      .filter(Boolean)
      .join('\n');

    const res = await callGeminiJson({
      apiKey: geminiApiKey,
      model,
      systemInstruction: baseSystem,
      userPrompt: newsPrompt,
    });

    if (!res.ok) {
      await logUsage(res.quotaExceeded ? 'quota_exceeded' : 'error');
      return jsonResponse({
        ok: false,
        quotaExceeded: res.quotaExceeded,
        message: res.message,
      });
    }

    await logUsage('ok');
    const p = res.parsed;
    const rawContent = typeof p.content === 'string' ? p.content.trim() : '';
    const groundedContent = ensureVerifiedReferencesSection(
      rawContent,
      validSources,
      researchedAt
    );

    const warningRaw =
      typeof p.insufficientSourceWarning === 'string' &&
      p.insufficientSourceWarning.trim().length > 0 &&
      p.insufficientSourceWarning.trim().toLowerCase() !== 'null'
        ? p.insufficientSourceWarning.trim()
        : null;

    return jsonResponse({
      ok: true,
      model,
      draft: {
        title: sanitizeString(p.title, 160) || validSources[0].headline,
        metaDescription: sanitizeString(p.metaDescription, 240),
        excerpt: sanitizeString(p.excerpt, 320) || sanitizeString(p.metaDescription, 240),
        category:
          sanitizeString(p.category, 60) ||
          validSources[0].categories?.[0] ||
          'Software Engineering',
        keywords: sanitizeStringArray(p.keywords, 10),
        tags: sanitizeStringArray(p.tags, 8),
        insufficientSourceWarning: warningRaw,
        content: groundedContent,
      },
      usage: {
        minuteRemaining: Math.max(0, maxPerMinute - minuteCount - 1),
        dailyRemaining: Math.max(0, maxPerDay - dayCount - 1),
      },
    });
  }

  // 6. Edit Draft / Edit Highlighted Selection
  const editAction = sanitizeString(body.editAction, 50);
  const spec = EDIT_ACTION_INSTRUCTIONS[editAction];
  if (!spec) {
    return jsonResponse({ ok: false, message: 'Unknown editing action.' }, 400);
  }

  const fullContent = sanitizeString(body.content, 24000);
  const currentTitle = sanitizeString(body.title, 200);
  const selectedText = sanitizeString(body.selectedText, 6000);

  if (!fullContent && !selectedText) {
    return jsonResponse({ ok: false, message: 'There is no draft content to edit.' }, 400);
  }

  const isSelectionEdit =
    selectedText.length > 0 && spec.target === 'content';

  const editPrompt = isSelectionEdit
    ? [
        `Apply the following editing action ONLY to the SELECTED PASSAGE below. Do NOT rewrite the rest of the article.`,
        `Editing Action: ${spec.instruction}`,
        currentTitle ? `Article Title (for context only): ${currentTitle}` : '',
        '',
        'SELECTED PASSAGE TO IMPROVE:',
        selectedText,
        '',
        'Return strict JSON: { "text": "Only the improved replacement for the selected passage, preserving Markdown formatting" }',
      ]
        .filter(Boolean)
        .join('\n')
    : spec.target === 'keywords' || spec.target === 'tags'
    ? [
        `Editing Task: ${spec.instruction}`,
        currentTitle ? `Article Title: ${currentTitle}` : '',
        '',
        'ARTICLE DRAFT:',
        fullContent.slice(0, 12000),
      ]
        .filter(Boolean)
        .join('\n')
    : spec.target === 'title' || spec.target === 'meta_description'
    ? [
        `Editing Task: ${spec.instruction}`,
        currentTitle ? `Current Title: ${currentTitle}` : '',
        '',
        'ARTICLE DRAFT:',
        fullContent.slice(0, 12000),
      ]
        .filter(Boolean)
        .join('\n')
    : [
        `Apply the following editing action to the Markdown article draft below.`,
        `Editing Action: ${spec.instruction}`,
        `Preserve any verified "## Sources & References" links untouched.`,
        currentTitle ? `Article Title: ${currentTitle}` : '',
        '',
        'ARTICLE DRAFT:',
        fullContent,
        '',
        'Return strict JSON: { "text": "The updated Markdown article body" }',
      ]
        .filter(Boolean)
        .join('\n');

  const res = await callGeminiJson({
    apiKey: geminiApiKey,
    model,
    systemInstruction: baseSystem,
    userPrompt: editPrompt,
  });

  if (!res.ok) {
    await logUsage(res.quotaExceeded ? 'quota_exceeded' : 'error');
    return jsonResponse({
      ok: false,
      quotaExceeded: res.quotaExceeded,
      message: res.message,
    });
  }

  await logUsage('ok');
  const p = res.parsed;

  if (spec.target === 'keywords' || spec.target === 'tags') {
    return jsonResponse({
      ok: true,
      model,
      editResult: {
        action: editAction,
        target: spec.target,
        items: sanitizeStringArray(p.items, 10),
      },
      usage: {
        minuteRemaining: Math.max(0, maxPerMinute - minuteCount - 1),
        dailyRemaining: Math.max(0, maxPerDay - dayCount - 1),
      },
    });
  }

  return jsonResponse({
    ok: true,
    model,
    editResult: {
      action: editAction,
      target: isSelectionEdit ? 'selection' : spec.target,
      text: typeof p.text === 'string' ? p.text.trim() : '',
    },
    usage: {
      minuteRemaining: Math.max(0, maxPerMinute - minuteCount - 1),
      dailyRemaining: Math.max(0, maxPerDay - dayCount - 1),
    },
  });
});
