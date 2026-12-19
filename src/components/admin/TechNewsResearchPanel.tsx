import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  ExternalLink,
  Loader2,
  Newspaper,
  RefreshCw,
  Rss,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { fetchTechNewsFeeds } from '../../services/aiAssistantService';
import {
  NEWS_CATEGORIES,
  WRITING_TONES,
  type NewsCategory,
  type NewsDateRange,
  type NewsItem,
  type TechNewsResponse,
  type WritingTone,
} from '../../types/aiAssistant';
import { formatArticleDate } from '../../utils/articleFormat';

interface TechNewsResearchPanelProps {
  generatingNews: boolean;
  onGenerateNewsArticle: (params: {
    sources: NewsItem[];
    researchedAt: string;
    tone: WritingTone;
    instructions: string;
  }) => Promise<void>;
}

const MAX_SELECTED_STORIES = 6;

export function TechNewsResearchPanel({
  generatingNews,
  onGenerateNewsArticle,
}: TechNewsResearchPanelProps) {
  const [category, setCategory] = useState<NewsCategory>('All');
  const [keyword, setKeyword] = useState('');
  const [dateRange, setDateRange] = useState<NewsDateRange>('7d');

  const [loadingFeeds, setLoadingFeeds] = useState(false);
  const [feedData, setFeedData] = useState<TechNewsResponse | null>(null);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [showFeedHealth, setShowFeedHealth] = useState(false);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [newsTone, setNewsTone] = useState<WritingTone>('Journalistic & Objective');
  const [angleInstructions, setAngleInstructions] = useState('');

  const handleFetchNews = async (
    overrides?: Partial<{
      category: NewsCategory;
      keyword: string;
      dateRange: NewsDateRange;
    }>
  ) => {
    if (loadingFeeds) return;
    const nextCategory = overrides?.category ?? category;
    const nextKeyword = overrides?.keyword ?? keyword;
    const nextDateRange = overrides?.dateRange ?? dateRange;

    setLoadingFeeds(true);
    setFeedError(null);

    try {
      const response = await fetchTechNewsFeeds({
        category: nextCategory,
        keyword: nextKeyword,
        dateRange: nextDateRange,
      });

      if (!response.ok) {
        setFeedError(response.message || 'Unable to retrieve technology news feeds.');
        return;
      }

      setFeedData(response);
      // Keep only selected IDs that still exist in fetched results
      setSelectedIds((prev) =>
        prev.filter((id) => response.items.some((item) => item.id === id))
      );
    } catch (err: unknown) {
      setFeedError(
        err instanceof Error ? err.message : 'Unable to fetch RSS/Atom feeds.'
      );
    } finally {
      setLoadingFeeds(false);
    }
  };

  // Instant client-side refinement on top of retrieved items
  const displayedItems = useMemo(() => {
    if (!feedData) return [];
    const q = keyword.trim().toLowerCase();
    return feedData.items.filter((item) => {
      if (category !== 'All' && !item.categories.includes(category)) return false;
      if (!q) return true;
      return `${item.headline} ${item.description} ${item.publisher}`
        .toLowerCase()
        .includes(q);
    });
  }, [feedData, keyword, category]);

  const selectedItems = useMemo(() => {
    if (!feedData) return [];
    return feedData.items.filter((item) => selectedIds.includes(item.id));
  }, [feedData, selectedIds]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= MAX_SELECTED_STORIES) return prev;
      return [...prev, id];
    });
  };

  return (
    <div className="space-y-5">
      {/* Research Filter & Fetch Bar */}
      <div className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-gold">
              <Rss className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Free Public RSS &amp; Atom Research</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
              Retrieves current headlines directly from verified technology publisher feeds (Google,
              Microsoft, OpenAI, GitHub, Cloudflare, Cisco, AWS, Krebs, BleepingComputer, TechCrunch,
              The Verge, Ars Technica, Android). Research works independently of Gemini API quota.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary"
              aria-hidden="true"
            />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleFetchNews();
                }
              }}
              placeholder="Filter headlines by keyword (e.g. Kubernetes, AI, CVE)..."
              aria-label="Filter retrieved tech news by keyword"
              className="w-full rounded-xl border border-line bg-navy/90 py-2.5 pl-10 pr-8 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword('')}
                aria-label="Clear keyword filter"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink-primary"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter news by category"
              value={category}
              onChange={(e) => {
                const nextCat = e.target.value as NewsCategory;
                setCategory(nextCat);
              }}
              className="w-full rounded-xl border border-line bg-navy/90 px-3.5 py-2.5 text-xs text-ink-primary focus:border-gold focus:outline-none"
            >
              {NEWS_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter news by publication date"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as NewsDateRange)}
              className="w-full rounded-xl border border-line bg-navy/90 px-3 py-2.5 font-mono text-xs text-ink-primary focus:border-gold focus:outline-none"
            >
              <option value="24h">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="all">All dates</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              disabled={loadingFeeds}
              onClick={() => handleFetchNews()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 py-2.5 text-xs font-semibold text-obsidian transition-colors hover:bg-gold-light disabled:opacity-60"
            >
              {loadingFeeds ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{feedData ? 'Refresh Feeds' : 'Fetch News'}</span>
            </button>
          </div>
        </div>

        {/* Feed Health Ribbon */}
        {feedData && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3 font-mono text-[11px] text-ink-secondary">
            <span>
              Researched {formatArticleDate(feedData.researchedAt)} ·{' '}
              <span className="text-emerald-300">
                {feedData.feedHealth.succeeded}/{feedData.feedHealth.total} feeds active
              </span>
              {feedData.feedHealth.failed > 0 && (
                <span className="text-amber-300">
                  {' '}
                  ({feedData.feedHealth.failed} unavailable)
                </span>
              )}{' '}
              · {displayedItems.length} stories shown
            </span>
            <button
              type="button"
              onClick={() => setShowFeedHealth((prev) => !prev)}
              className="text-gold hover:text-gold-light"
            >
              {showFeedHealth ? 'Hide feed status' : 'View feed status'}
            </button>
          </div>
        )}

        {showFeedHealth && feedData && (
          <div className="mt-3 grid gap-2 rounded-xl border border-line bg-obsidian/70 p-3 sm:grid-cols-2 lg:grid-cols-3">
            {feedData.feedHealth.feeds.map((feed) => (
              <div
                key={feed.url}
                className="flex items-center justify-between gap-2 rounded-lg border border-line/60 bg-navy/60 px-3 py-1.5 font-mono text-[11px]"
              >
                <span className="truncate text-ink-primary">{feed.publisher}</span>
                <span className={feed.ok ? 'text-emerald-300' : 'text-amber-300'}>
                  {feed.ok ? `${feed.itemCount} items` : feed.error || 'Unavailable'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Error State */}
      {feedError && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm text-amber-100 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <p className="text-xs leading-relaxed">{feedError}</p>
          </div>
          <button
            type="button"
            onClick={() => handleFetchNews()}
            className="shrink-0 rounded-xl border border-gold/60 bg-gold/15 px-3.5 py-2 text-xs font-semibold text-gold hover:bg-gold hover:text-obsidian"
          >
            Retry
          </button>
        </div>
      )}

      {/* Selected Stories Generation Bar */}
      {selectedItems.length > 0 && feedData && (
        <div className="rounded-2xl border border-gold/45 bg-navy/90 p-5 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-semibold text-gold">
                {selectedItems.length}{' '}
                {selectedItems.length === 1 ? 'Story Selected' : 'Related Stories Selected'} (max{' '}
                {MAX_SELECTED_STORIES})
              </p>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Gemini will synthesize ONLY these retrieved stories and attach clickable verified
                source links.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="font-mono text-xs text-ink-secondary hover:text-ink-primary"
            >
              Clear selection
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <input
                type="text"
                value={angleInstructions}
                onChange={(e) => setAngleInstructions(e.target.value)}
                placeholder="Optional angle (e.g. Focus on implications for backend developers)..."
                className="w-full rounded-xl border border-line bg-obsidian px-3.5 py-2.5 text-xs text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <select
                aria-label="News article writing tone"
                value={newsTone}
                onChange={(e) => setNewsTone(e.target.value as WritingTone)}
                className="w-full rounded-xl border border-line bg-obsidian px-3 py-2.5 text-xs text-ink-primary focus:border-gold focus:outline-none"
              >
                {WRITING_TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <button
                type="button"
                disabled={generatingNews}
                onClick={() =>
                  onGenerateNewsArticle({
                    sources: selectedItems,
                    researchedAt: feedData.researchedAt,
                    tone: newsTone,
                    instructions: angleInstructions,
                  })
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 py-2.5 text-xs font-semibold text-obsidian transition-colors hover:bg-gold-light disabled:opacity-60"
              >
                {generatingNews ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Generate News Article</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading Skeletons */}
      {loadingFeeds && (
        <div className="grid gap-4 md:grid-cols-2" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-3 rounded-2xl border border-line bg-surface p-5">
              <div className="h-3 w-1/3 animate-pulse rounded bg-navy" />
              <div className="h-5 w-4/5 animate-pulse rounded bg-navy" />
              <div className="h-12 w-full animate-pulse rounded bg-navy" />
            </div>
          ))}
        </div>
      )}

      {/* Initial Prompt Before First Fetch */}
      {!loadingFeeds && !feedData && !feedError && (
        <div className="rounded-2xl border border-line bg-surface/80 p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-gold/35 bg-gold/10 text-gold">
            <Newspaper className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-display text-lg font-semibold text-ink-primary">
            Research Live Technology News
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-secondary">
            Click <strong className="text-ink-primary">Fetch News</strong> to pull recent headlines
            from verified publisher RSS/Atom feeds, inspect original sources, and select one or more
            stories to synthesize a grounded news article.
          </p>
        </div>
      )}

      {/* Empty Match State */}
      {!loadingFeeds && feedData && displayedItems.length === 0 && (
        <div className="rounded-2xl border border-line bg-surface/80 p-10 text-center">
          <p className="font-display text-base font-semibold text-ink-primary">
            No matching news stories were retrieved
          </p>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-ink-secondary">
            No stories matched your current category, keyword, or date filter across the available
            RSS/Atom feeds. Try widening the date window to 30 days or selecting &ldquo;All
            Categories&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setKeyword('');
              setDateRange('30d');
              handleFetchNews({ category: 'All', keyword: '', dateRange: '30d' });
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-gold/60 bg-gold/10 px-4 py-2 text-xs font-semibold text-gold hover:bg-gold hover:text-obsidian"
          >
            Reset Filters &amp; Refresh
          </button>
        </div>
      )}

      {/* Retrieved Stories Grid */}
      {!loadingFeeds && displayedItems.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {displayedItems.map((item) => {
            const isSelected = selectedIds.includes(item.id);
            const atMax = !isSelected && selectedIds.length >= MAX_SELECTED_STORIES;
            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                  isSelected
                    ? 'border-gold bg-gold/[0.06]'
                    : 'border-line bg-surface hover:border-gold/45'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                      <span className="rounded-md border border-electric/35 bg-electric/10 px-2 py-0.5 text-electric">
                        {item.publisher}
                      </span>
                      <span className="inline-flex items-center gap-1 text-ink-secondary">
                        <Calendar className="h-3 w-3 text-gold" aria-hidden="true" />
                        {item.publishedAt
                          ? formatArticleDate(item.publishedAt)
                          : 'Date unlisted'}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={atMax}
                      onClick={() => toggleSelect(item.id)}
                      aria-pressed={isSelected}
                      aria-label={isSelected ? `Deselect ${item.headline}` : `Select ${item.headline}`}
                      className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border px-2.5 font-mono text-[11px] font-medium transition-colors disabled:opacity-40 ${
                        isSelected
                          ? 'border-gold bg-gold text-obsidian'
                          : 'border-line bg-navy text-ink-secondary hover:border-gold/60 hover:text-gold'
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3" aria-hidden="true" />}
                      <span>{isSelected ? 'Selected' : 'Select'}</span>
                    </button>
                  </div>

                  <h4 className="mt-3 font-display text-sm font-semibold leading-snug text-ink-primary sm:text-base">
                    {item.headline}
                  </h4>

                  {item.description && (
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-ink-secondary">
                      {item.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {item.categories.slice(0, 2).map((cat) => (
                      <span
                        key={cat}
                        className="rounded border border-line bg-navy px-2 py-0.5 font-mono text-[10px] text-ink-secondary"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>

                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-gold hover:text-gold-light"
                  >
                    <span>View Source</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
