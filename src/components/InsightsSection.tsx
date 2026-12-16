import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, BookOpen, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { isSupabaseConfigured } from '../lib/supabase';
import { fetchPublishedArticles } from '../services/blogService';
import type { Article } from '../types/blog';
import { ArticleCard } from './ArticleCard';
import { NewsletterBanner } from './NewsletterBanner';
import { SectionHeader } from './SectionHeader';

export function InsightsSection() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchPublishedArticles(12)
      .then((data) => {
        if (!cancelled) setArticles(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load published articles right now.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(articles.map((a) => a.category).filter(Boolean)));
    return ['All', ...unique];
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((article) => {
      const matchesCategory =
        selectedCategory === 'All' || article.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q) ||
        article.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [articles, searchQuery, selectedCategory]);

  const visibleArticles = filteredArticles.slice(0, 6);

  return (
    <section
      id="insights"
      className="relative border-t border-line/70 py-24 lg:py-32"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeader
            kicker="Insights / Technical Blog"
            title="Engineering Notes & Technical Writing."
            description="Practical articles on software development, backend architecture, networking, and lessons from building real-world systems."
          />

          <Link
            to="/insights"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink-primary transition-colors hover:border-gold/60 hover:text-gold"
          >
            <span>All Insights</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Search & Category Controls (shown when articles exist) */}
        {articles.length > 0 && (
          <div className="mt-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search articles, topics, or tags..."
                aria-label="Search published insights"
                className="w-full rounded-xl border border-line bg-navy/90 py-2.5 pl-10 pr-9 text-sm text-ink-primary placeholder:text-ink-secondary/60 transition-colors focus:border-gold focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-secondary hover:text-ink-primary"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                      active
                        ? 'border-gold bg-gold text-obsidian font-semibold'
                        : 'border-line bg-navy/80 text-ink-secondary hover:border-gold/50 hover:text-ink-primary'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="overflow-hidden rounded-2xl border border-line bg-surface"
              >
                <div className="aspect-[16/9] animate-pulse bg-navy" />
                <div className="space-y-3 p-6">
                  <div className="h-3 w-1/2 animate-pulse rounded bg-navy" />
                  <div className="h-5 w-4/5 animate-pulse rounded bg-navy" />
                  <div className="h-14 w-full animate-pulse rounded bg-navy" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div
            role="alert"
            className="mt-12 flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-6 text-sm text-amber-100"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <p className="font-semibold text-ink-primary">Unable to load Insights</p>
              <p className="mt-1 text-ink-secondary">{error}</p>
            </div>
          </div>
        )}

        {/* Empty / Unconfigured State */}
        {!loading && !error && articles.length === 0 && (
          <div className="mt-12 rounded-2xl border border-line bg-surface/80 p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-gold/35 bg-gold/10 text-gold">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-ink-primary">
              Insights Coming Soon
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-secondary">
              {isSupabaseConfigured
                ? 'No published articles are live yet. Check back soon for engineering write-ups, backend architecture notes, and IT guides.'
                : 'Technical write-ups and engineering articles will appear here once published from the AJIT.dev Insights CMS.'}
            </p>
          </div>
        )}

        {/* Search/Filter Empty Match */}
        {!loading && !error && articles.length > 0 && visibleArticles.length === 0 && (
          <div className="mt-10 rounded-2xl border border-line bg-surface/80 p-10 text-center">
            <p className="font-display text-base font-semibold text-ink-primary">
              No articles match your current filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-gold/60 bg-gold/10 px-4 py-2 text-xs font-semibold text-gold hover:bg-gold hover:text-obsidian"
            >
              Reset search &amp; filters
            </button>
          </div>
        )}

        {/* Articles Grid */}
        {!loading && !error && visibleArticles.length > 0 && (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleArticles.map((article, idx) => (
              <ArticleCard key={article.id} article={article} index={idx} />
            ))}
          </div>
        )}

        {/* Homepage Newsletter Subscription Banner */}
        <div className="mt-14">
          <NewsletterBanner />
        </div>
      </div>
    </section>
  );
}
