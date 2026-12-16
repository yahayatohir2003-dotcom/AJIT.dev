export interface ArticleSharePayload {
  title: string;
  excerpt: string;
  slug: string;
  origin?: string;
}

export interface SocialShareLinks {
  url: string;
  whatsapp: string;
  facebook: string;
  linkedin: string;
  x: string;
  telegram: string;
  email: string;
}

/**
 * Always constructs the canonical unique URL for an individual article,
 * never the homepage URL.
 */
export function buildArticleCanonicalUrl(slug: string, origin?: string): string {
  const cleanSlug = encodeURIComponent(slug.trim());
  const baseOrigin =
    origin?.replace(/\/+$/, '') ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://ajit.dev');
  return `${baseOrigin}/insights/${cleanSlug}`;
}

export function buildSocialShareLinks(payload: ArticleSharePayload): SocialShareLinks {
  const url = buildArticleCanonicalUrl(payload.slug, payload.origin);
  const title = payload.title.trim();
  const excerpt = payload.excerpt.trim();
  const summaryText = excerpt ? `${title} — ${excerpt}` : title;
  const emailBody = excerpt
    ? `${title}\n\n${excerpt}\n\nRead the full article: ${url}`
    : `${title}\n\nRead the full article: ${url}`;

  return {
    url,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${summaryText}\n\n${url}`)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      url
    )}&quote=${encodeURIComponent(title)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      title
    )}&url=${encodeURIComponent(url)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(
      summaryText
    )}`,
    email: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(emailBody)}`,
  };
}

export type NativeShareOutcome =
  | { status: 'shared' }
  | { status: 'cancelled' }
  | { status: 'unsupported' }
  | { status: 'error'; message: string };

export async function attemptNativeShare(
  payload: ArticleSharePayload
): Promise<NativeShareOutcome> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return { status: 'unsupported' };
  }

  const url = buildArticleCanonicalUrl(payload.slug, payload.origin);
  const shareData: ShareData = {
    title: payload.title.trim(),
    text: payload.excerpt.trim() || payload.title.trim(),
    url,
  };

  if (typeof navigator.canShare === 'function') {
    try {
      if (!navigator.canShare(shareData)) {
        return { status: 'unsupported' };
      }
    } catch {
      return { status: 'unsupported' };
    }
  }

  try {
    await navigator.share(shareData);
    return { status: 'shared' };
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { status: 'cancelled' };
    }
    if (
      typeof err === 'object' &&
      err !== null &&
      'name' in err &&
      (err as { name?: string }).name === 'AbortError'
    ) {
      return { status: 'cancelled' };
    }
    return {
      status: 'error',
      message:
        err instanceof Error ? err.message : 'Native sharing is unavailable on this browser.',
    };
  }
}
