import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderOpen,
  Globe,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AiWritingAssistantPanel } from '../components/admin/AiWritingAssistantPanel';
import { ArticleEditor } from '../components/admin/ArticleEditor';
import { NewsletterManagementPanel } from '../components/admin/NewsletterManagementPanel';
import { siteConfig } from '../config/siteConfig';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  createArticle,
  deleteArticle,
  fetchAllArticlesAdmin,
  signOutAdmin,
  updateArticle,
  verifyAdminSession,
  type AdminUserInfo,
} from '../services/blogService';
import {
  fetchAdminNewsletterOverview,
  shouldTriggerPublishNotification,
  triggerArticleNotification,
} from '../services/readerService';
import type { Article, ArticleFormPayload } from '../types/blog';
import type { AdminNewsletterOverview, ArticleNotificationRun } from '../types/reader';
import { formatArticleDate } from '../utils/articleFormat';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState<AdminUserInfo | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [activeTab, setActiveTab] = useState<'articles' | 'ai-assistant' | 'newsletter'>(
    'articles'
  );
  const [aiInitialDraft, setAiInitialDraft] = useState<Partial<ArticleFormPayload> | null>(
    null
  );

  const [articles, setArticles] = useState<Article[]>([]);
  const [loadingArticles, setLoadingArticles] = useState(false);

  const [newsletterOverview, setNewsletterOverview] =
    useState<AdminNewsletterOverview | null>(null);
  const [loadingNewsletter, setLoadingNewsletter] = useState(false);
  const [newsletterError, setNewsletterError] = useState<string | null>(null);
  const [retryingArticleId, setRetryingArticleId] = useState<string | null>(null);

  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [editorMode, setEditorMode] = useState<'list' | 'create' | 'edit'>('list');
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [deletingArticle, setDeletingArticle] = useState<Article | null>(null);
  const [deletingInFlight, setDeletingInFlight] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Admin Dashboard | AJIT.dev';
    return () => {
      document.title = 'AJIT.dev — Muhammad Tohir | IT Professional & Full Stack Developer';
    };
  }, []);

  const loadArticles = useCallback(async () => {
    setLoadingArticles(true);
    try {
      const data = await fetchAllArticlesAdmin();
      setArticles(data);
    } catch (err: unknown) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load articles.',
      });
    } finally {
      setLoadingArticles(false);
    }
  }, []);

  const loadNewsletterOverview = useCallback(async () => {
    setLoadingNewsletter(true);
    setNewsletterError(null);
    try {
      const overview = await fetchAdminNewsletterOverview();
      setNewsletterOverview(overview);
    } catch (err: unknown) {
      setNewsletterError(
        err instanceof Error ? err.message : 'Unable to load newsletter overview.'
      );
    } finally {
      setLoadingNewsletter(false);
    }
  }, []);

  // Strict authorization guard (completely isolated from reader_profiles)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      navigate('/admin/login', { replace: true });
      return;
    }

    let cancelled = false;
    verifyAdminSession()
      .then((verified) => {
        if (cancelled) return;
        if (!verified) {
          navigate('/admin/login', { replace: true });
          return;
        }
        setAdmin(verified);
        loadArticles();
        loadNewsletterOverview();
      })
      .finally(() => {
        if (!cancelled) setAuthChecking(false);
      });

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setAdmin(null);
        navigate('/admin/login', { replace: true });
      }
    });

    return () => {
      cancelled = true;
      authListener.subscription.unsubscribe();
    };
  }, [navigate, loadArticles, loadNewsletterOverview]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(articles.map((a) => a.category).filter(Boolean)));
    return ['All', ...unique];
  }, [articles]);

  const notificationByArticleId = useMemo(() => {
    const map = new Map<string, ArticleNotificationRun>();
    for (const run of newsletterOverview?.delivery_runs ?? []) {
      map.set(run.article_id, run);
    }
    return map;
  }, [newsletterOverview]);

  const stats = useMemo(() => {
    const published = articles.filter((a) => a.status === 'published').length;
    const drafts = articles.filter((a) => a.status === 'draft').length;
    const categoryCount = new Set(articles.map((a) => a.category).filter(Boolean)).size;
    return {
      total: articles.length,
      published,
      drafts,
      categories: categoryCount,
    };
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.slug.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [articles, searchQuery, statusFilter, categoryFilter]);

  const handleSaveArticle = async (
    payload: ArticleFormPayload,
    existingId: string | null
  ) => {
    if (!admin) return;
    const previousStatus = editingArticle?.status ?? null;
    let savedArticle: Article;

    if (existingId) {
      savedArticle = await updateArticle(existingId, payload);
    } else {
      savedArticle = await createArticle(payload, admin.id);
    }

    // Trigger subscriber notifications ONLY on transition into published state
    if (shouldTriggerPublishNotification(previousStatus, payload.status)) {
      const notifyRes = await triggerArticleNotification(savedArticle.id, false);
      if (notifyRes.ok) {
        setBanner({
          type: 'success',
          message: `"${payload.title}" published. ${notifyRes.message}`,
        });
      } else {
        setBanner({
          type: 'error',
          message: `"${payload.title}" was published, but subscriber notifications were not delivered: ${notifyRes.message}`,
        });
      }
      await loadNewsletterOverview();
    } else {
      setBanner({
        type: 'success',
        message:
          payload.status === 'published'
            ? `"${payload.title}" updated (no duplicate subscriber notification sent).`
            : `"${payload.title}" saved as draft (no subscriber notification sent).`,
      });
    }

    setEditorMode('list');
    setEditingArticle(null);
    setAiInitialDraft(null);
    await loadArticles();
  };

  const handleSaveAiDraftDirectly = async (draftPayload: ArticleFormPayload) => {
    if (!admin) return;
    // Enforce draft-only saving — never auto-publishes or triggers subscriber emails
    const strictDraft: ArticleFormPayload = {
      ...draftPayload,
      status: 'draft',
      published_at: null,
    };
    await createArticle(strictDraft, admin.id);
    setBanner({
      type: 'success',
      message: `"${strictDraft.title}" saved as a draft in Articles. Review it in the Article Editor before publishing.`,
    });
    await loadArticles();
  };

  const handleInsertAiDraftIntoEditor = (draftPayload: ArticleFormPayload) => {
    setEditingArticle(null);
    setAiInitialDraft({
      ...draftPayload,
      status: 'draft',
      published_at: null,
    });
    setEditorMode('create');
    setActiveTab('articles');
    setBanner(null);
  };

  const handleTogglePublish = async (article: Article) => {
    if (togglingId) return;
    setTogglingId(article.id);
    setBanner(null);

    const previousStatus = article.status;
    const nextStatus = previousStatus === 'published' ? 'draft' : 'published';
    const nextPublishedAt =
      nextStatus === 'published'
        ? article.published_at || new Date().toISOString()
        : article.published_at;

    try {
      await updateArticle(article.id, {
        title: article.title,
        slug: article.slug,
        excerpt: article.excerpt,
        content: article.content,
        featured_image_url: article.featured_image_url,
        featured_image_path: article.featured_image_path,
        category: article.category,
        tags: article.tags,
        status: nextStatus,
        published_at: nextPublishedAt,
        reading_time_minutes: article.reading_time_minutes,
        author_name: article.author_name || siteConfig.name,
      });

      if (shouldTriggerPublishNotification(previousStatus, nextStatus)) {
        const notifyRes = await triggerArticleNotification(article.id, false);
        setBanner({
          type: notifyRes.ok ? 'success' : 'error',
          message: notifyRes.ok
            ? `"${article.title}" is now published. ${notifyRes.message}`
            : `"${article.title}" is now published, but notifications were not sent: ${notifyRes.message}`,
        });
        await loadNewsletterOverview();
      } else {
        setBanner({
          type: 'success',
          message: `"${article.title}" moved to drafts.`,
        });
      }

      await loadArticles();
    } catch (err: unknown) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to update article status.',
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleRetryNotification = async (articleId: string) => {
    if (retryingArticleId) return;
    setRetryingArticleId(articleId);
    setBanner(null);

    try {
      const res = await triggerArticleNotification(articleId, true);
      setBanner({
        type: res.ok ? 'success' : 'error',
        message: res.message,
      });
      await loadNewsletterOverview();
    } finally {
      setRetryingArticleId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingArticle || deletingInFlight) return;
    setDeletingInFlight(true);
    setBanner(null);

    try {
      await deleteArticle(deletingArticle);
      setBanner({
        type: 'success',
        message: `"${deletingArticle.title}" has been permanently deleted.`,
      });
      setDeletingArticle(null);
      await loadArticles();
      await loadNewsletterOverview();
    } catch (err: unknown) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to delete article.',
      });
    } finally {
      setDeletingInFlight(false);
    }
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    navigate('/admin/login', { replace: true });
  };

  if (authChecking || !admin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-obsidian px-5 text-ink-secondary">
        <img
          src={siteConfig.brandIcon}
          alt={siteConfig.brand}
          width={40}
          height={40}
          draggable={false}
          className="h-10 w-10 select-none rounded-xl"
        />
        <div className="flex items-center gap-2.5 font-mono text-xs">
          <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden="true" />
          <span>Verifying administrator session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-obsidian text-ink-primary">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 border-b border-line bg-obsidian/90 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              aria-label="View public portfolio"
              className="inline-flex items-center focus-visible:rounded-md"
            >
              <img
                src={siteConfig.logo}
                alt={siteConfig.brand}
                width={1985}
                height={665}
                decoding="async"
                draggable={false}
                className="h-7 w-auto shrink-0 select-none object-contain transition-opacity duration-200 hover:opacity-90 sm:h-8"
              />
            </Link>
            <span className="rounded-md border border-gold/40 bg-gold/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-gold">
              Admin
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/insights"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 font-mono text-xs text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold sm:inline-flex"
            >
              <span>Public Insights</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <span className="hidden font-mono text-xs text-ink-secondary md:inline">
              {admin.email}
            </span>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 font-mono text-xs text-ink-primary transition-colors hover:border-red-400/60 hover:text-red-300"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        {banner && (
          <div
            role={banner.type === 'error' ? 'alert' : 'status'}
            className={`mb-6 flex items-center justify-between gap-3 rounded-xl border p-4 text-sm ${
              banner.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-100'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {banner.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              )}
              <span>{banner.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Dismiss notification"
              className="rounded p-1 opacity-75 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {editorMode !== 'list' ? (
          <ArticleEditor
            article={editingArticle}
            initialDraft={aiInitialDraft}
            onSave={handleSaveArticle}
            onCancel={() => {
              setEditorMode('list');
              setEditingArticle(null);
              setAiInitialDraft(null);
            }}
          />
        ) : (
          <>
            {/* Dashboard Heading, Tabs & Primary CTA */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-gold">
                  Content &amp; Membership Management
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold text-ink-primary sm:text-3xl">
                  Insights Dashboard
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div
                  role="tablist"
                  aria-label="Admin dashboard views"
                  className="inline-flex rounded-xl border border-line bg-surface p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'articles'}
                    onClick={() => setActiveTab('articles')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-mono text-xs transition-colors ${
                      activeTab === 'articles'
                        ? 'bg-gold font-semibold text-obsidian'
                        : 'text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Articles</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'ai-assistant'}
                    onClick={() => setActiveTab('ai-assistant')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-mono text-xs transition-colors ${
                      activeTab === 'ai-assistant'
                        ? 'bg-gold font-semibold text-obsidian'
                        : 'text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>AI Writing Assistant</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'newsletter'}
                    onClick={() => setActiveTab('newsletter')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-mono text-xs transition-colors ${
                      activeTab === 'newsletter'
                        ? 'bg-gold font-semibold text-obsidian'
                        : 'text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Newsletter &amp; Readers</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingArticle(null);
                    setAiInitialDraft(null);
                    setEditorMode('create');
                    setBanner(null);
                  }}
                  className="inline-flex w-fit items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-sm font-semibold text-obsidian transition-colors hover:bg-gold-light"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>New Article</span>
                </button>
              </div>
            </div>

            {activeTab === 'ai-assistant' ? (
              <AiWritingAssistantPanel
                onInsertIntoEditor={handleInsertAiDraftIntoEditor}
                onSaveAsDraft={handleSaveAiDraftDirectly}
              />
            ) : activeTab === 'newsletter' ? (
              <NewsletterManagementPanel
                overview={newsletterOverview}
                loading={loadingNewsletter}
                error={newsletterError}
                retryingArticleId={retryingArticleId}
                onRefresh={loadNewsletterOverview}
                onRetryNotification={handleRetryNotification}
              />
            ) : (
              <>
                {/* Overview Stats */}
                <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: 'Total Articles', value: stats.total, icon: BookOpen, accent: 'gold' },
                    { label: 'Published', value: stats.published, icon: Globe, accent: 'electric' },
                    { label: 'Drafts', value: stats.drafts, icon: FileText, accent: 'gold' },
                    {
                      label: newsletterOverview ? 'Active Subscribers' : 'Categories',
                      value: newsletterOverview
                        ? newsletterOverview.summary.active_subscribers
                        : stats.categories,
                      icon: newsletterOverview ? Bell : FolderOpen,
                      accent: 'electric',
                    },
                  ].map((stat) => {
                    const Icon = stat.icon;
                    return (
                      <div
                        key={stat.label}
                        className="flex items-center justify-between rounded-2xl border border-line bg-surface p-5"
                      >
                        <div>
                          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-secondary">
                            {stat.label}
                          </p>
                          <p className="mt-2 font-display text-3xl font-bold text-ink-primary">
                            {stat.value}
                          </p>
                        </div>
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
                            stat.accent === 'gold'
                              ? 'border-gold/35 bg-gold/10 text-gold'
                              : 'border-electric/35 bg-electric/10 text-electric'
                          }`}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Search & Filters */}
                <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="relative w-full lg:max-w-sm">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search title, slug, or tags..."
                      className="w-full rounded-xl border border-line bg-navy/90 py-2.5 pl-10 pr-4 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex rounded-xl border border-line bg-navy p-1">
                      {(['all', 'published', 'draft'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setStatusFilter(status)}
                          className={`rounded-lg px-3 py-1.5 font-mono text-xs capitalize transition-colors ${
                            statusFilter === status
                              ? 'bg-gold font-semibold text-obsidian'
                              : 'text-ink-secondary hover:text-ink-primary'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>

                    <select
                      aria-label="Filter by category"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="rounded-xl border border-line bg-navy px-3.5 py-2 font-mono text-xs text-ink-primary focus:border-gold focus:outline-none"
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat === 'All' ? `All Categories (${stats.categories})` : cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Articles List */}
                <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface">
                  {loadingArticles ? (
                    <div className="flex items-center justify-center gap-2 p-12 text-sm text-ink-secondary">
                      <Loader2 className="h-4 w-4 animate-spin text-gold" aria-hidden="true" />
                      <span>Loading articles...</span>
                    </div>
                  ) : filteredArticles.length === 0 ? (
                    <div className="p-12 text-center">
                      <FolderOpen className="mx-auto h-9 w-9 text-gold" aria-hidden="true" />
                      <p className="mt-3 font-display text-base font-semibold text-ink-primary">
                        {articles.length === 0
                          ? 'No articles created yet'
                          : 'No articles match your filters'}
                      </p>
                      <p className="mt-1 text-sm text-ink-secondary">
                        {articles.length === 0
                          ? 'Create your first technical insight or engineering write-up.'
                          : 'Try clearing your search or status filter.'}
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-line/80">
                      {filteredArticles.map((article) => {
                        const isPublished = article.status === 'published';
                        const deliveryRun = notificationByArticleId.get(article.id);
                        return (
                          <div
                            key={article.id}
                            className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-navy/50 sm:flex-row sm:items-center"
                          >
                            <div className="flex min-w-0 items-start gap-4">
                              <div className="hidden h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-line bg-obsidian sm:block">
                                {article.featured_image_url ? (
                                  <img
                                    src={article.featured_image_url}
                                    alt=""
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center bg-navy text-gold/60">
                                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                                      isPublished
                                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                        : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                                    }`}
                                  >
                                    {article.status}
                                  </span>

                                  {isPublished && deliveryRun && (
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                                        deliveryRun.status === 'completed'
                                          ? 'border-electric/40 bg-electric/10 text-electric'
                                          : deliveryRun.status === 'skipped'
                                          ? 'border-line bg-navy text-ink-secondary'
                                          : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                                      }`}
                                    >
                                      <Bell className="h-2.5 w-2.5" aria-hidden="true" />
                                      {deliveryRun.status === 'completed'
                                        ? `Notified (${deliveryRun.sent_count})`
                                        : deliveryRun.status === 'skipped'
                                        ? '0 Subscribers'
                                        : `Notify: ${deliveryRun.status}`}
                                    </span>
                                  )}

                                  <span className="font-mono text-[11px] text-electric">
                                    {article.category}
                                  </span>
                                  <span className="font-mono text-[11px] text-ink-secondary">
                                    · {formatArticleDate(article.published_at || article.updated_at)}
                                  </span>
                                </div>

                                <h3 className="mt-1.5 truncate font-display text-base font-semibold text-ink-primary">
                                  {article.title}
                                </h3>
                                <p className="mt-0.5 truncate font-mono text-[11px] text-ink-secondary">
                                  /insights/{article.slug} · {article.reading_time_minutes} min read
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={togglingId === article.id}
                                onClick={() => handleTogglePublish(article)}
                                className="rounded-lg border border-line bg-navy px-3 py-1.5 font-mono text-xs text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold disabled:opacity-50"
                              >
                                {togglingId === article.id
                                  ? 'Updating...'
                                  : isPublished
                                  ? 'Unpublish'
                                  : 'Publish'}
                              </button>

                              {isPublished && (
                                <Link
                                  to={`/insights/${article.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Open ${article.title}`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-navy text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </Link>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  setEditingArticle(article);
                                  setEditorMode('edit');
                                  setBanner(null);
                                }}
                                aria-label={`Edit ${article.title}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-navy text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => setDeletingArticle(article)}
                                aria-label={`Delete ${article.title}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-navy text-ink-secondary transition-colors hover:border-red-500/60 hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </main>

      {/* Delete Confirmation Modal */}
      {deletingArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={() => !deletingInFlight && setDeletingArticle(null)}
            className="fixed inset-0 bg-obsidian/85 backdrop-blur-sm"
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-line bg-navy p-6 shadow-2xl">
            <h2
              id="delete-modal-title"
              className="font-display text-lg font-bold text-ink-primary"
            >
              Delete Article?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              This will permanently remove{' '}
              <span className="font-semibold text-ink-primary">
                &ldquo;{deletingArticle.title}&rdquo;
              </span>{' '}
              and its uploaded cover image. This action cannot be undone.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={deletingInFlight}
                onClick={() => setDeletingArticle(null)}
                className="rounded-xl border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink-primary hover:border-gold/50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingInFlight}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"
              >
                {deletingInFlight && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Delete Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
