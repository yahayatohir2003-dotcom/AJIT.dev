import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Link2,
  Share2,
  Tag,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ArticleCard } from '../components/ArticleCard';
import { Footer } from '../components/Footer';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { Navbar } from '../components/Navbar';
import { NewsletterBanner } from '../components/NewsletterBanner';
import { ShareArticleModal } from '../components/ShareArticleModal';
import { siteConfig } from '../config/siteConfig';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  fetchPublishedArticleBySlug,
  fetchRelatedArticles,
} from '../services/blogService';
import type { Article } from '../types/blog';
import { formatArticleDate } from '../utils/articleFormat';
import {
  attemptNativeShare,
  buildArticleCanonicalUrl,
} from '../utils/shareUtils';

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<Article | null>(null);
  const [related, setRelated] = useState<Article[]>([]);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [slug]);

  useEffect(() => {
    if (!slug || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setArticle(null);
    setRelated([]);

    fetchPublishedArticleBySlug(slug)
      .then(async (found) => {
        if (cancelled) return;
        setArticle(found);
        if (found) {
          document.title = `${found.title} | AJIT.dev Insights`;
          const relatedList = await fetchRelatedArticles(found, 3);
          if (!cancelled) setRelated(relatedList);
        } else {
          document.title = 'Article Not Found | AJIT.dev Insights';
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load article.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      document.title = 'AJIT.dev — Muhammad Tohir | IT Professional & Full Stack Developer';
    };
  }, [slug]);

  const handleUniversalShare = async () => {
    if (!article) return;
    setShareFeedback(null);

    const outcome = await attemptNativeShare({
      title: article.title,
      excerpt: article.excerpt,
      slug: article.slug,
    });

    if (outcome.status === 'shared') {
      setShareFeedback('Article shared');
      window.setTimeout(() => setShareFeedback(null), 2600);
      return;
    }

    // Do NOT falsely report success when user cancels the native share sheet
    if (outcome.status === 'cancelled') {
      return;
    }

    // Unsupported browser or non-abort native share error -> open fallback modal
    setShareModalOpen(true);
  };

  const handleCopyCanonicalLink = async () => {
    if (!article) return;
    const url = buildArticleCanonicalUrl(article.slug);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setShareModalOpen(true);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-ink-primary">
      <Navbar />

      <main id="main-content" className="flex-1 pt-28 pb-24 sm:pt-32">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <div className="mb-8 flex items-center gap-3 font-mono text-xs text-ink-secondary">
            <Link
              to="/insights"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-gold"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All Insights</span>
            </Link>
            <span className="text-line">/</span>
            <Link to="/" className="transition-colors hover:text-gold">
              Portfolio
            </Link>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="space-y-6" aria-busy="true">
              <div className="h-6 w-32 animate-pulse rounded bg-surface" />
              <div className="h-12 w-4/5 animate-pulse rounded bg-surface" />
              <div className="aspect-[16/9] animate-pulse rounded-2xl bg-surface" />
              <div className="space-y-3 pt-4">
                <div className="h-4 w-full animate-pulse rounded bg-surface" />
                <div className="h-4 w-11/12 animate-pulse rounded bg-surface" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-surface" />
              </div>
            </div>
          )}

          {/* Error State */}
          {!loading && error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-6 text-sm text-amber-100"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <div>
                <p className="font-semibold text-ink-primary">Error loading article</p>
                <p className="mt-1 text-ink-secondary">{error}</p>
              </div>
            </div>
          )}

          {/* Not Found / Unpublished */}
          {!loading && !error && !article && (
            <div className="rounded-2xl border border-line bg-surface p-12 text-center">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold">
                404 / Not Found
              </p>
              <h1 className="mt-3 font-display text-2xl font-bold text-ink-primary sm:text-3xl">
                Article Unavailable
              </h1>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-secondary">
                This article may have been moved, unpublished, or the URL may be incorrect.
              </p>
              <Link
                to="/insights"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-sm font-semibold text-obsidian hover:bg-gold-light"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Browse Insights</span>
              </Link>
            </div>
          )}

          {/* Published Article View */}
          {!loading && !error && article && (
            <article>
              <header>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-md border border-gold/40 bg-gold/10 px-3 py-1 font-mono text-xs font-medium text-gold">
                    {article.category}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary">
                    <Calendar className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                    {formatArticleDate(article.published_at || article.created_at)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary">
                    <Clock className="h-3.5 w-3.5 text-electric" aria-hidden="true" />
                    {article.reading_time_minutes} min read
                  </span>
                </div>

                <h1 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight text-ink-primary sm:text-4xl lg:text-[2.65rem]">
                  {article.title}
                </h1>

                {article.excerpt && (
                  <p className="mt-4 text-base leading-relaxed text-ink-secondary sm:text-lg">
                    {article.excerpt}
                  </p>
                )}

                {/* Author & Universal Share Controls */}
                <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-y border-line/80 py-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={siteConfig.profileImage}
                      alt={article.author_name || siteConfig.name}
                      className="h-10 w-10 rounded-full border border-gold/40 object-cover object-top"
                    />
                    <div>
                      <p className="font-display text-sm font-semibold text-ink-primary">
                        {article.author_name || siteConfig.name}
                      </p>
                      <p className="font-mono text-[11px] text-ink-secondary">
                        {siteConfig.brand} · {siteConfig.title}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {shareFeedback && (
                      <span
                        role="status"
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-300"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>{shareFeedback}</span>
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={handleUniversalShare}
                      aria-label="Share this article"
                      className="inline-flex h-9 items-center gap-2 rounded-lg border border-gold/60 bg-gold/10 px-3.5 font-mono text-xs font-semibold text-gold transition-colors hover:bg-gold hover:text-obsidian"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Share</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyCanonicalLink}
                      aria-label="Copy article link"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 font-mono text-xs text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                          <span className="text-gold">Copied</span>
                        </>
                      ) : (
                        <>
                          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">Copy Link</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </header>

              {/* Featured Image */}
              {article.featured_image_url && (
                <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-navy">
                  <img
                    src={article.featured_image_url}
                    alt={article.title}
                    className="max-h-[480px] w-full object-cover"
                  />
                </div>
              )}

              {/* Article Body */}
              <div className="mt-10 rounded-2xl border border-line/70 bg-surface/50 p-6 sm:p-10">
                <MarkdownRenderer content={article.content} />
              </div>

              {/* Tags & Bottom Share Prompt */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line/80 pt-6">
                <div className="flex flex-wrap items-center gap-2">
                  {article.tags.length > 0 && (
                    <>
                      <span className="mr-1 inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary">
                        <Tag className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                        Tags:
                      </span>
                      {article.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-lg border border-line bg-navy px-3 py-1 font-mono text-xs text-ink-secondary"
                        >
                          #{tag}
                        </span>
                      ))}
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleUniversalShare}
                  className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 font-mono text-xs text-ink-primary transition-colors hover:border-gold/60 hover:text-gold"
                >
                  <Share2 className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  <span>Share this article</span>
                </button>
              </div>

              {/* Newsletter Subscription Section */}
              <div className="mt-14">
                <NewsletterBanner compact />
              </div>

              <ShareArticleModal
                open={shareModalOpen}
                article={{
                  title: article.title,
                  excerpt: article.excerpt,
                  slug: article.slug,
                }}
                onClose={() => setShareModalOpen(false)}
              />
            </article>
          )}
        </div>

        {/* Related Articles */}
        {!loading && !error && related.length > 0 && (
          <section
            aria-label="Related articles"
            className="mx-auto mt-20 max-w-6xl border-t border-line/80 px-5 pt-16 sm:px-8"
          >
            <div className="mb-8 flex items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-gold">
                  Continue Reading
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-ink-primary">
                  Related Insights
                </h2>
              </div>
              <Link
                to="/insights"
                className="font-mono text-xs text-gold hover:text-gold-light"
              >
                View all →
              </Link>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {related.map((item, idx) => (
                <ArticleCard key={item.id} article={item} index={idx} />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
