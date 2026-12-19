import { supabase } from '../lib/supabase';
import type {
  AiEditAction,
  AiWriterResponse,
  ArticleLength,
  NewsCategory,
  NewsDateRange,
  NewsItem,
  TechNewsResponse,
  TutorialDomain,
  WritingTone,
} from '../types/aiAssistant';

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY first.'
    );
  }
  return supabase;
}

/**
 * Retrieves technology news from verified public RSS/Atom feeds via the
 * server-side `ajit-tech-news` Supabase Edge Function.
 * Completely independent of Gemini API quota.
 */
export async function fetchTechNewsFeeds(params: {
  category: NewsCategory;
  keyword: string;
  dateRange: NewsDateRange;
}): Promise<TechNewsResponse> {
  const client = requireSupabase();
  try {
    const { data, error } = await client.functions.invoke('ajit-tech-news', {
      body: {
        category: params.category,
        keyword: params.keyword.trim(),
        dateRange: params.dateRange,
      },
    });

    if (error) {
      return {
        ok: false,
        researchedAt: new Date().toISOString(),
        items: [],
        totalBeforeFilter: 0,
        feedHealth: { total: 0, succeeded: 0, failed: 0, feeds: [] },
        message:
          error.message ||
          'The `ajit-tech-news` Edge Function is not deployed yet or unreachable. Deploy it with `supabase functions deploy ajit-tech-news`.',
      };
    }

    return data as TechNewsResponse;
  } catch (err: unknown) {
    return {
      ok: false,
      researchedAt: new Date().toISOString(),
      items: [],
      totalBeforeFilter: 0,
      feedHealth: { total: 0, succeeded: 0, failed: 0, feeds: [] },
      message:
        err instanceof Error
          ? `Unable to reach the tech news research function (${err.message}).`
          : 'Unable to reach the tech news research function.',
    };
  }
}

async function invokeAiWriter(body: Record<string, unknown>): Promise<AiWriterResponse> {
  const client = requireSupabase();
  try {
    const { data, error } = await client.functions.invoke('ajit-ai-writer', {
      body,
    });

    if (error) {
      return {
        ok: false,
        configured: false,
        message:
          error.message ||
          'The `ajit-ai-writer` Edge Function is not deployed yet or unreachable. Deploy it with `supabase functions deploy ajit-ai-writer` and set `GEMINI_API_KEY`.',
      };
    }

    return (
      (data as AiWriterResponse) ?? {
        ok: false,
        message: 'Unexpected empty response from AI Writing Assistant.',
      }
    );
  } catch (err: unknown) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? `Unable to reach the AI Writing Assistant (${err.message}).`
          : 'Unable to reach the AI Writing Assistant.',
    };
  }
}

export function generateAiArticle(params: {
  topic: string;
  instructions: string;
  audience: string;
  tone: WritingTone;
  length: ArticleLength;
  keywords: string;
}): Promise<AiWriterResponse> {
  return invokeAiWriter({
    action: 'write_article',
    ...params,
  });
}

export function generateAiTutorial(params: {
  topic: string;
  domain: TutorialDomain;
  skillLevel: string;
  instructions: string;
  keywords: string;
}): Promise<AiWriterResponse> {
  return invokeAiWriter({
    action: 'create_tutorial',
    ...params,
  });
}

export function generateAiNewsArticle(params: {
  sources: NewsItem[];
  researchedAt: string;
  tone: WritingTone;
  instructions: string;
}): Promise<AiWriterResponse> {
  return invokeAiWriter({
    action: 'generate_news',
    sources: params.sources,
    researchedAt: params.researchedAt,
    tone: params.tone,
    instructions: params.instructions,
  });
}

export function runAiEditAction(params: {
  editAction: AiEditAction;
  title: string;
  content: string;
  selectedText?: string;
}): Promise<AiWriterResponse> {
  return invokeAiWriter({
    action: 'edit_draft',
    ...params,
  });
}
