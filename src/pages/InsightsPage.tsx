import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, BookOpen, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ArticleCard } from '../components/ArticleCard';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { NewsletterBanner } from '../components/NewsletterBanner';
import { SectionHeader } from '../components/SectionHeader';
import { isSupabaseConfigured } from '../lib/supabase';
import { fetchPublishedArticles } from '../services/blogService';
import type { Article } from '../types/blog';

export function InsightsPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    window.scrollTo({ top: 0 });
    document.title = 'Insights | AJIT.dev — Muhammad Tohir';
    return () => {
      document.title = 'AJIT.dev — Muhammad Tohir | IT Professional & Full Stack Developer';
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchPublishedArticles()
      .then((data) => {
        if (!cancelled) setArticles(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Unable to fetch published articles.'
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
        article.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [articles, searchQuery, selectedCategory]);

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-ink-primary">
      <Navbar />

      <main id="main-content" className="relative flex-1 pt-28 pb-24 sm:pt-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[360px] bg-architectural-grid opacity-40 [mask-image:linear-gradient(to_bottom,#000_25%,transparent_100%)]"
        />

        <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-2 font-mono text-xs text-ink-secondary transition-colors hover:text-gold"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Portfolio</span>
          </Link>

          <SectionHeader
            kicker="Insights / Technical Blog"
            title="Articles, Architecture & Engineering Notes."
            description="Deep dives into full-stack systems, backend engineering, networking, and practical software problem-solving by Muhammad Tohir."
          />

          {/* Search & Category Filter Bar */}
          <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-line bg-navy/70 p-4 sm:p-5 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, excerpt, category, or tag..."
                aria-label="Search insights"
                className="w-full rounded-xl border border-line bg-obsidian/90 py-2.5 pl-10 pr-9 text-sm text-ink-primary placeholder:text-ink-secondary/60 transition-colors focus:border-gold focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-secondary hover:text-ink-primary"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {categories.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                      active
                        ? 'border-gold bg-gold font-semibold text-obsidian'
                        : 'border-line bg-obsidian/80 text-ink-secondary hover:border-gold/50 hover:text-ink-primary'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Loading Skeleton */}
          {loading && (
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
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

          {/* Error Banner */}
          {!loading && error && (
            <div
              role="alert"
              className="mt-10 flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-6 text-sm text-amber-100"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <div>
                <p className="font-semibold text-ink-primary">Unable to load published articles</p>
                <p className="mt-1 text-ink-secondary">{error}</p>
              </div>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && articles.length === 0 && (
            <div className="mt-12 rounded-2xl border border-line bg-surface p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-gold/35 bg-gold/10 text-gold">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold text-ink-primary">
                No Published Articles Yet
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-secondary">
                {isSupabaseConfigured
                  ? 'Articles published from the AJIT.dev dashboard will automatically appear here.'
                  : 'Connect your Supabase project (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) and publish your first article to populate Insights.'}
              </p>
              <Link
                to="/"
                className="mt-6 inline-flex items-center gap-2 rounded-xl border border-gold/60 bg-gold/10 px-5 py-2.5 text-sm font-medium text-gold transition-colors hover:bg-gold hover:text-obsidian"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Return to Portfolio</span>
              </Link>
            </div>
          )}

          {/* No Match After Filter */}
          {!loading && !error && articles.length > 0 && filteredArticles.length === 0 && (
            <div className="mt-12 rounded-2xl border border-line bg-surface p-10 text-center">
              <p className="font-display text-lg font-semibold text-ink-primary">
                No matching articles found
              </p>
              <p className="mt-2 text-sm text-ink-secondary">
                Try adjusting your search keywords or selecting a different category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gold px-4 py-2.5 text-xs font-semibold text-obsidian hover:bg-gold-light"
              >
                Clear All Filters
              </button>
            </div>
          )}

          {/* Published Articles Grid */}
          {!loading && !error && filteredArticles.length > 0 && (
            <>
              <p className="mt-6 font-mono text-xs text-ink-secondary">
                Showing {filteredArticles.length}{' '}
                {filteredArticles.length === 1 ? 'article' : 'articles'}
              </p>
              <div className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredArticles.map((article, idx) => (
                  <ArticleCard key={article.id} article={article} index={idx} />
                ))}
              </div>
            </>
          )}

          {/* Insights Page Newsletter Subscription Banner */}
          <div className="mt-16">
            <NewsletterBanner />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
