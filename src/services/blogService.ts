import { BLOG_IMAGES_BUCKET, supabase } from '../lib/supabase';
import type { Article, ArticleFormPayload } from '../types/blog';

export interface AdminUserInfo {
  id: string;
  email: string;
}

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect the Insights database.'
    );
  }
  return supabase;
}

// ============================================================================
// Public Blog Queries (strictly published articles only)
// ============================================================================

export async function fetchPublishedArticles(limit?: number): Promise<Article[]> {
  const client = requireSupabase();
  const nowIso = new Date().toISOString();

  let query = client
    .from('articles')
    .select('*')
    .eq('status', 'published')
    .or(`published_at.is.null,published_at.lte.${nowIso}`)
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (typeof limit === 'number' && limit > 0) {
    query = query.limit(limit);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || 'Failed to load published articles.');
  }
  return (data ?? []) as Article[];
}

export async function fetchPublishedArticleBySlug(slug: string): Promise<Article | null> {
  const client = requireSupabase();
  const nowIso = new Date().toISOString();

  const { data, error } = await client
    .from('articles')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .or(`published_at.is.null,published_at.lte.${nowIso}`)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Failed to load article.');
  }
  return (data as Article | null) ?? null;
}

export async function fetchRelatedArticles(
  currentArticle: Article,
  limit = 3
): Promise<Article[]> {
  const client = requireSupabase();
  const nowIso = new Date().toISOString();

  const { data, error } = await client
    .from('articles')
    .select('*')
    .eq('status', 'published')
    .neq('id', currentArticle.id)
    .or(`published_at.is.null,published_at.lte.${nowIso}`)
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(10);

  if (error || !data) {
    return [];
  }

  const candidates = data as Article[];
  const sameCategory = candidates.filter((a) => a.category === currentArticle.category);
  const others = candidates.filter((a) => a.category !== currentArticle.category);
  return [...sameCategory, ...others].slice(0, limit);
}

// ============================================================================
// Admin Authentication & Authorization
// ============================================================================

export async function verifyAdminSession(): Promise<AdminUserInfo | null> {
  if (!supabase) return null;

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.user) {
    return null;
  }

  const { data: adminRow, error: adminError } = await supabase
    .from('admin_users')
    .select('user_id, email, role')
    .eq('user_id', session.user.id)
    .eq('role', 'admin')
    .maybeSingle();

  if (adminError || !adminRow) {
    return null;
  }

  return {
    id: session.user.id,
    email: adminRow.email || session.user.email || '',
  };
}

export async function signInAdmin(
  email: string,
  password: string
): Promise<AdminUserInfo> {
  const client = requireSupabase();

  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error || !data.user) {
    throw new Error(error?.message || 'Invalid email or password.');
  }

  const { data: adminRow, error: adminError } = await client
    .from('admin_users')
    .select('user_id, email, role')
    .eq('user_id', data.user.id)
    .eq('role', 'admin')
    .maybeSingle();

  if (adminError || !adminRow) {
    await client.auth.signOut();
    throw new Error(
      'Access denied. This account is not authorized as an AJIT.dev administrator.'
    );
  }

  return {
    id: data.user.id,
    email: adminRow.email || data.user.email || email.trim(),
  };
}

export async function signOutAdmin(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

// ============================================================================
// Admin CRUD & Image Storage
// ============================================================================

export async function fetchAllArticlesAdmin(): Promise<Article[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('articles')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to load dashboard articles.');
  }
  return (data ?? []) as Article[];
}

export async function createArticle(
  payload: ArticleFormPayload,
  authorId: string
): Promise<Article> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('articles')
    .insert({
      ...payload,
      author_id: authorId,
    })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('An article with this URL slug already exists. Choose a unique slug.');
    }
    throw new Error(error.message || 'Failed to create article.');
  }
  return data as Article;
}

export async function updateArticle(
  id: string,
  payload: ArticleFormPayload
): Promise<Article> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('articles')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('Another article already uses this URL slug. Choose a unique slug.');
    }
    throw new Error(error.message || 'Failed to update article.');
  }
  return data as Article;
}

export async function deleteArticle(article: Article): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('articles').delete().eq('id', article.id);

  if (error) {
    throw new Error(error.message || 'Failed to delete article.');
  }

  if (article.featured_image_path) {
    await deleteFeaturedImage(article.featured_image_path).catch(() => {
      // Non-fatal cleanup error after article row deletion
    });
  }
}

export async function uploadFeaturedImage(
  file: File
): Promise<{ publicUrl: string; path: string }> {
  const client = requireSupabase();

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Unsupported image type. Please upload a JPEG, PNG, WebP, or AVIF image.');
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('Image exceeds the 5 MB size limit. Please compress or choose a smaller file.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
  const safeBase = file.name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'cover';
  const uniqueSuffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : String(Date.now());
  const filePath = `covers/${Date.now()}-${uniqueSuffix}-${safeBase}.${ext}`;

  const { error: uploadError } = await client.storage
    .from(BLOG_IMAGES_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) {
    throw new Error(uploadError.message || 'Failed to upload featured image.');
  }

  const { data } = client.storage.from(BLOG_IMAGES_BUCKET).getPublicUrl(filePath);
  return {
    publicUrl: data.publicUrl,
    path: filePath,
  };
}

export async function deleteFeaturedImage(path: string): Promise<void> {
  if (!supabase || !path) return;
  await supabase.storage.from(BLOG_IMAGES_BUCKET).remove([path]);
}
