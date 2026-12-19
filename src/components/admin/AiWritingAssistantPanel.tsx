import { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  FileEdit,
  GraduationCap,
  Loader2,
  Newspaper,
  RefreshCw,
  Save,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { siteConfig } from '../../config/siteConfig';
import {
  generateAiArticle,
  generateAiNewsArticle,
  generateAiTutorial,
  runAiEditAction,
} from '../../services/aiAssistantService';
import {
  AI_EDIT_ACTIONS,
  TUTORIAL_DOMAINS,
  WRITING_TONES,
  type AiAssistantMode,
  type AiEditAction,
  type ArticleLength,
  type GeneratedDraft,
  type NewsItem,
  type TutorialDomain,
  type WritingTone,
} from '../../types/aiAssistant';
import type { ArticleFormPayload } from '../../types/blog';
import { buildDraftArticlePayload, spliceSelectedText } from '../../utils/aiDraftUtils';
import { estimateReadingTime, formatArticleDate } from '../../utils/articleFormat';
import { MarkdownRenderer } from '../MarkdownRenderer';
import { TechNewsResearchPanel } from './TechNewsResearchPanel';

interface AiWritingAssistantPanelProps {
  onInsertIntoEditor: (draftPayload: ArticleFormPayload) => void;
  onSaveAsDraft: (draftPayload: ArticleFormPayload) => Promise<void>;
}

export function AiWritingAssistantPanel({
  onInsertIntoEditor,
  onSaveAsDraft,
}: AiWritingAssistantPanelProps) {
  const [mode, setMode] = useState<AiAssistantMode>('article');

  // Mode A: Write an Article
  const [articleTopic, setArticleTopic] = useState('');
  const [articleInstructions, setArticleInstructions] = useState('');
  const [articleAudience, setArticleAudience] = useState('Developers & IT Professionals');
  const [articleTone, setArticleTone] = useState<WritingTone>('Professional & Authoritative');
  const [articleLength, setArticleLength] = useState<ArticleLength>('medium');
  const [articleKeywords, setArticleKeywords] = useState('');

  // Mode B: Create a Tutorial
  const [tutorialTopic, setTutorialTopic] = useState('');
  const [tutorialDomain, setTutorialDomain] = useState<TutorialDomain>('Software Engineering');
  const [tutorialLevel, setTutorialLevel] = useState('Intermediate');
  const [tutorialInstructions, setTutorialInstructions] = useState('');
  const [tutorialKeywords, setTutorialKeywords] = useState('');

  // Remember last news request for Regenerate
  const lastNewsRequestRef = useRef<{
    sources: NewsItem[];
    researchedAt: string;
    tone: WritingTone;
    instructions: string;
  } | null>(null);

  // Generated Draft State
  const [draft, setDraft] = useState<GeneratedDraft | null>(null);
  const [draftView, setDraftView] = useState<'edit' | 'preview'>('edit');
  const [generating, setGenerating] = useState(false);
  const [editingAction, setEditingAction] = useState<AiEditAction | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [copied, setCopied] = useState(false);

  const [usage, setUsage] = useState<{
    minuteRemaining: number;
    dailyRemaining: number;
  } | null>(null);
  const [notice, setNotice] = useState<{
    type: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);

  // Track highlighted selection inside the editable content textarea
  const contentTextareaRef = useRef<HTMLTextAreaElement>(null);
  const [selectionRange, setSelectionRange] = useState<{
    start: number;
    end: number;
    text: string;
  } | null>(null);

  const captureSelection = () => {
    const el = contentTextareaRef.current;
    if (!el || !draft) {
      setSelectionRange(null);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (end > start) {
      const text = draft.content.slice(start, end);
      if (text.trim().length > 0) {
        setSelectionRange({ start, end, text });
        return;
      }
    }
    setSelectionRange(null);
  };

  const handleGenerateArticle = async () => {
    if (generating) return;
    if (articleTopic.trim().length < 3) {
      setNotice({
        type: 'error',
        message: 'Please enter an article topic or title (at least 3 characters).',
      });
      return;
    }

    setGenerating(true);
    setNotice(null);
    try {
      const res = await generateAiArticle({
        topic: articleTopic,
        instructions: articleInstructions,
        audience: articleAudience,
        tone: articleTone,
        length: articleLength,
        keywords: articleKeywords,
      });

      if (!res.ok || !res.draft) {
        setNotice({
          type: res.quotaExceeded || res.rateLimited ? 'warning' : 'error',
          message: res.message || 'Unable to generate article.',
        });
        return;
      }

      setDraft({
        ...res.draft,
        model: res.model || 'gemini-3.5-flash-lite',
        mode: 'article',
      });
      setSelectionRange(null);
      setDraftView('edit');
      if (res.usage) setUsage(res.usage);
      setNotice({
        type: 'success',
        message:
          'Article draft generated. Review, refine with AI tools, or insert into the Article Editor—nothing is published automatically.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateTutorial = async () => {
    if (generating) return;
    if (tutorialTopic.trim().length < 3) {
      setNotice({
        type: 'error',
        message: 'Please enter a tutorial topic (at least 3 characters).',
      });
      return;
    }

    setGenerating(true);
    setNotice(null);
    try {
      const res = await generateAiTutorial({
        topic: tutorialTopic,
        domain: tutorialDomain,
        skillLevel: tutorialLevel,
        instructions: tutorialInstructions,
        keywords: tutorialKeywords,
      });

      if (!res.ok || !res.draft) {
        setNotice({
          type: res.quotaExceeded || res.rateLimited ? 'warning' : 'error',
          message: res.message || 'Unable to generate tutorial.',
        });
        return;
      }

      setDraft({
        ...res.draft,
        model: res.model || 'gemini-3.5-flash-lite',
        mode: 'tutorial',
      });
      setSelectionRange(null);
      setDraftView('edit');
      if (res.usage) setUsage(res.usage);
      setNotice({
        type: 'success',
        message:
          'Technical tutorial draft generated. Review code snippets and commands carefully before saving or publishing.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateNews = async (params: {
    sources: NewsItem[];
    researchedAt: string;
    tone: WritingTone;
    instructions: string;
  }) => {
    if (generating) return;
    lastNewsRequestRef.current = params;
    setGenerating(true);
    setNotice(null);

    try {
      const res = await generateAiNewsArticle(params);
      if (!res.ok || !res.draft) {
        setNotice({
          type: res.quotaExceeded || res.rateLimited ? 'warning' : 'error',
          message: res.message || 'Unable to generate news article.',
        });
        return;
      }

      setDraft({
        ...res.draft,
        model: res.model || 'gemini-3.5-flash-lite',
        mode: 'news',
        sources: params.sources,
        researchedAt: params.researchedAt,
      });
      setSelectionRange(null);
      setDraftView('edit');
      if (res.usage) setUsage(res.usage);
      setNotice({
        type: 'success',
        message: `Grounded news draft generated from ${params.sources.length} verified ${
          params.sources.length === 1 ? 'source' : 'sources'
        } with clickable references appended.`,
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerate = async () => {
    if (!draft || generating) return;
    if (draft.mode === 'article') {
      await handleGenerateArticle();
    } else if (draft.mode === 'tutorial') {
      await handleGenerateTutorial();
    } else if (draft.mode === 'news' && lastNewsRequestRef.current) {
      await handleGenerateNews(lastNewsRequestRef.current);
    }
  };

  const handleRunEdit = async (actionId: AiEditAction) => {
    if (!draft || editingAction !== null || generating) return;

    const actionMeta = AI_EDIT_ACTIONS.find((a) => a.id === actionId);
    const useSelection = Boolean(actionMeta?.supportsSelection && selectionRange?.text);

    setEditingAction(actionId);
    setNotice(null);

    try {
      const res = await runAiEditAction({
        editAction: actionId,
        title: draft.title,
        content: draft.content,
        selectedText: useSelection ? selectionRange?.text : undefined,
      });

      if (!res.ok || !res.editResult) {
        setNotice({
          type: res.quotaExceeded || res.rateLimited ? 'warning' : 'error',
          message: res.message || 'Unable to apply AI editing action.',
        });
        return;
      }

      if (res.usage) setUsage(res.usage);
      const { target, text, items } = res.editResult;

      if (target === 'selection' && selectionRange && typeof text === 'string' && text) {
        setDraft((prev) =>
          prev
            ? {
                ...prev,
                content: spliceSelectedText(
                  prev.content,
                  selectionRange.start,
                  selectionRange.end,
                  text
                ),
              }
            : prev
        );
        setSelectionRange(null);
        setNotice({
          type: 'success',
          message: `Applied "${actionMeta?.label}" to your selected passage only.`,
        });
      } else if (target === 'content' && typeof text === 'string' && text) {
        setDraft((prev) => (prev ? { ...prev, content: text } : prev));
        setNotice({
          type: 'success',
          message: `Applied "${actionMeta?.label}" to the draft content.`,
        });
      } else if (target === 'title' && typeof text === 'string' && text) {
        setDraft((prev) => (prev ? { ...prev, title: text } : prev));
        setNotice({ type: 'success', message: 'Updated SEO title.' });
      } else if (target === 'meta_description' && typeof text === 'string' && text) {
        setDraft((prev) =>
          prev ? { ...prev, metaDescription: text, excerpt: text } : prev
        );
        setNotice({ type: 'success', message: 'Updated meta description.' });
      } else if (target === 'keywords' && Array.isArray(items)) {
        setDraft((prev) => (prev ? { ...prev, keywords: items } : prev));
        setNotice({ type: 'success', message: 'Updated suggested SEO keywords.' });
      } else if (target === 'tags' && Array.isArray(items)) {
        setDraft((prev) => (prev ? { ...prev, tags: items } : prev));
        setNotice({ type: 'success', message: 'Updated suggested article tags.' });
      }
    } finally {
      setEditingAction(null);
    }
  };

  const handleCopyContent = async () => {
    if (!draft) return;
    const bundle = `# ${draft.title}\n\n${draft.content}`;
    try {
      await navigator.clipboard.writeText(bundle);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice({
        type: 'error',
        message: 'Clipboard access blocked—please select and copy from the editor directly.',
      });
    }
  };

  const handleSaveDraftClick = async () => {
    if (!draft || savingDraft) return;
    setSavingDraft(true);
    setNotice(null);
    try {
      const payload = buildDraftArticlePayload(draft, siteConfig.name);
      await onSaveAsDraft(payload);
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save draft.',
      });
    } finally {
      setSavingDraft(false);
    }
  };

  const handleInsertIntoEditorClick = () => {
    if (!draft) return;
    const payload = buildDraftArticlePayload(draft, siteConfig.name);
    onInsertIntoEditor(payload);
  };

  return (
    <div className="mt-8 space-y-6">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-6 lg:flex-row lg:items-center">
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-gold">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>AI Writing Assistant · Gemini Free-Tier Safe</span>
          </div>
          <h2 className="mt-1 font-display text-xl font-bold text-ink-primary sm:text-2xl">
            Draft Articles, Tutorials &amp; Grounded Tech News
          </h2>
          <p className="mt-1 text-xs text-ink-secondary">
            All AI outputs stay strictly as editable drafts until you personally review and publish.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'article' as const, label: 'Write an Article', icon: BookOpen },
            { id: 'tutorial' as const, label: 'Create a Tutorial', icon: GraduationCap },
            { id: 'news' as const, label: 'Research Tech News', icon: Newspaper },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 font-mono text-xs transition-colors ${
                  active
                    ? 'border-gold bg-gold font-semibold text-obsidian'
                    : 'border-line bg-navy text-ink-secondary hover:border-gold/50 hover:text-ink-primary'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback Banner */}
      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
            notice.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : notice.type === 'warning'
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-100'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          ) : notice.type === 'warning' ? (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          ) : (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          )}
          <p className="text-xs leading-relaxed sm:text-sm">{notice.message}</p>
        </div>
      )}

      {/* MODE A: Write an Article */}
      {mode === 'article' && (
        <div className="rounded-2xl border border-line bg-surface p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="ai-article-topic"
                className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
              >
                Article Topic or Working Title
              </label>
              <input
                id="ai-article-topic"
                type="text"
                value={articleTopic}
                onChange={(e) => setArticleTopic(e.target.value)}
                placeholder="e.g. Why Row Level Security Matters in Modern Full-Stack Apps"
                className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="ai-article-instructions"
                className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
              >
                Brief Description or Instructions
              </label>
              <textarea
                id="ai-article-instructions"
                rows={3}
                value={articleInstructions}
                onChange={(e) => setArticleInstructions(e.target.value)}
                placeholder="Outline specific points, architectures, real-world scenarios, or takeaways to cover..."
                className="w-full resize-y rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ai-article-audience"
                className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
              >
                Target Audience
              </label>
              <input
                id="ai-article-audience"
                type="text"
                value={articleAudience}
                onChange={(e) => setArticleAudience(e.target.value)}
                placeholder="e.g. Backend developers, CS students, IT teams"
                className="w-full rounded-xl border border-line bg-navy/90 px-4 py-2.5 text-sm text-ink-primary focus:border-gold focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ai-article-tone"
                className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
              >
                Preferred Writing Tone
              </label>
              <select
                id="ai-article-tone"
                value={articleTone}
                onChange={(e) => setArticleTone(e.target.value as WritingTone)}
                className="w-full rounded-xl border border-line bg-navy/90 px-3.5 py-2.5 text-sm text-ink-primary focus:border-gold focus:outline-none"
              >
                {WRITING_TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ai-article-length"
                className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
              >
                Desired Article Length
              </label>
              <select
                id="ai-article-length"
                value={articleLength}
                onChange={(e) => setArticleLength(e.target.value as ArticleLength)}
                className="w-full rounded-xl border border-line bg-navy/90 px-3.5 py-2.5 text-sm text-ink-primary focus:border-gold focus:outline-none"
              >
                <option value="short">Short (600–850 words)</option>
                <option value="medium">Medium (1,000–1,400 words)</option>
                <option value="long">Long Deep-Dive (1,600–2,200 words)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="ai-article-keywords"
                className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
              >
                Optional Keywords (comma-separated)
              </label>
              <input
                id="ai-article-keywords"
                type="text"
                value={articleKeywords}
                onChange={(e) => setArticleKeywords(e.target.value)}
                placeholder="PostgreSQL, RLS, Supabase, web security"
                className="w-full rounded-xl border border-line bg-navy/90 px-4 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end">
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerateArticle}
              className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-obsidian transition-colors hover:bg-gold-light disabled:opacity-60"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating Article...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Generate Article</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* MODE B: Create a Tutorial */}
      {mode === 'tutorial' && (
        <div className="rounded-2xl border border-line bg-surface p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="ai-tutorial-topic"
                className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
              >
                Tutorial Topic
              </label>
              <input
                id="ai-tutorial-topic"
                type="text"
                value={tutorialTopic}
                onChange={(e) => setTutorialTopic(e.target.value)}
                placeholder="e.g. Configuring VLAN Segmentation & Inter-VLAN Routing in Cisco Packet Tracer"
                className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ai-tutorial-domain"
                className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
              >
                Technical Domain
              </label>
              <select
                id="ai-tutorial-domain"
                value={tutorialDomain}
                onChange={(e) => setTutorialDomain(e.target.value as TutorialDomain)}
                className="w-full rounded-xl border border-line bg-navy/90 px-3.5 py-2.5 text-sm text-ink-primary focus:border-gold focus:outline-none"
              >
                {TUTORIAL_DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ai-tutorial-level"
                className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
              >
                Skill Level
              </label>
              <select
                id="ai-tutorial-level"
                value={tutorialLevel}
                onChange={(e) => setTutorialLevel(e.target.value)}
                className="w-full rounded-xl border border-line bg-navy/90 px-3.5 py-2.5 text-sm text-ink-primary focus:border-gold focus:outline-none"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="ai-tutorial-instructions"
                className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
              >
                Tools, Stack or Specific Walkthrough Notes
              </label>
              <textarea
                id="ai-tutorial-instructions"
                rows={3}
                value={tutorialInstructions}
                onChange={(e) => setTutorialInstructions(e.target.value)}
                placeholder="Specify languages, OS, CLI tools, common pitfalls to troubleshoot, or expected outputs..."
                className="w-full resize-y rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="ai-tutorial-keywords"
                className="mb-1.5 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
              >
                Optional Keywords
              </label>
              <input
                id="ai-tutorial-keywords"
                type="text"
                value={tutorialKeywords}
                onChange={(e) => setTutorialKeywords(e.target.value)}
                placeholder="FastAPI, Python, REST API, PostgreSQL"
                className="w-full rounded-xl border border-line bg-navy/90 px-4 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end">
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerateTutorial}
              className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-obsidian transition-colors hover:bg-gold-light disabled:opacity-60"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Building Tutorial...</span>
                </>
              ) : (
                <>
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  <span>Generate Tutorial</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* MODE C: Research Technology News */}
      {mode === 'news' && (
        <TechNewsResearchPanel
          generatingNews={generating}
          onGenerateNewsArticle={handleGenerateNews}
        />
      )}

      {/* GENERATED DRAFT WORKSPACE + AI EDITING TOOLS */}
      {draft && (
        <div className="space-y-5 rounded-2xl border border-gold/40 bg-surface p-6 shadow-card">
          {/* Top Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="rounded-md border border-gold/40 bg-gold/10 px-2.5 py-0.5 uppercase text-gold">
                  Draft Output · {draft.mode}
                </span>
                <span className="text-ink-secondary">
                  ~{estimateReadingTime(draft.content)} min read
                </span>
                <span className="text-line">·</span>
                <span className="text-electric">{draft.model}</span>
                {usage && (
                  <>
                    <span className="text-line">·</span>
                    <span className="text-ink-secondary">
                      {usage.dailyRemaining} daily requests left
                    </span>
                  </>
                )}
              </div>
              <h3 className="mt-1.5 font-display text-lg font-bold text-ink-primary">
                Review, Refine &amp; Send to Editor
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-line bg-navy p-1">
                <button
                  type="button"
                  onClick={() => setDraftView('edit')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs ${
                    draftView === 'edit'
                      ? 'bg-gold font-semibold text-obsidian'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDraftView('preview')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs ${
                    draftView === 'preview'
                      ? 'bg-gold font-semibold text-obsidian'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Preview</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleCopyContent}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-navy px-3 py-2 font-mono text-xs text-ink-primary hover:border-gold/60 hover:text-gold"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-gold" />
                    <span className="text-gold">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Content</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={generating}
                onClick={handleRegenerate}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-navy px-3 py-2 font-mono text-xs text-ink-primary hover:border-gold/60 hover:text-gold disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${generating ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Regenerate</span>
              </button>

              <button
                type="button"
                disabled={savingDraft}
                onClick={handleSaveDraftClick}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gold/60 bg-gold/10 px-3.5 py-2 font-mono text-xs font-semibold text-gold hover:bg-gold hover:text-obsidian disabled:opacity-50"
              >
                {savingDraft ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Save as Draft</span>
              </button>

              <button
                type="button"
                onClick={handleInsertIntoEditorClick}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-obsidian hover:bg-gold-light"
              >
                <span>Insert into Existing Article Editor</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Insufficient Source Warning (Honest Gap Reporting for Tech News) */}
          {draft.insufficientSourceWarning && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <p className="font-semibold text-ink-primary">
                  Source Verification Note (Check Original Links Before Publishing)
                </p>
                <p className="mt-1">{draft.insufficientSourceWarning}</p>
              </div>
            </div>
          )}

          {/* Grounded News Source Summary Ribbon */}
          {draft.sources && draft.sources.length > 0 && (
            <div className="rounded-xl border border-line bg-navy/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-ink-secondary">
                <span className="text-gold">Verified Feed Sources Used ({draft.sources.length})</span>
                {draft.researchedAt && (
                  <span>Research performed: {formatArticleDate(draft.researchedAt)}</span>
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {draft.sources.map((src) => (
                  <a
                    key={src.id}
                    href={src.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-obsidian px-3 py-1.5 text-xs text-ink-primary hover:border-gold/60 hover:text-gold"
                  >
                    <span className="max-w-[240px] truncate">{src.headline}</span>
                    <span className="font-mono text-[10px] text-ink-secondary">
                      ({src.publisher} ·{' '}
                      {src.publishedAt ? formatArticleDate(src.publishedAt) : 'Date unlisted'})
                    </span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-gold" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* AI Editing Toolbar (13 Tools + Highlighted Selection Support) */}
          <div className="rounded-xl border border-line bg-navy/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-gold">
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>AI Editing Tools</span>
              </div>

              {selectionRange ? (
                <span className="rounded-md border border-electric/45 bg-electric/15 px-2.5 py-0.5 font-mono text-[11px] text-electric">
                  Selection active ({selectionRange.text.length} chars) — text tools edit ONLY
                  selected text
                </span>
              ) : (
                <span className="font-mono text-[11px] text-ink-secondary">
                  Tip: highlight text in the draft below to edit just that passage
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {AI_EDIT_ACTIONS.map((action) => {
                const isRunning = editingAction === action.id;
                const targetsSelection = Boolean(action.supportsSelection && selectionRange);
                return (
                  <button
                    key={action.id}
                    type="button"
                    disabled={editingAction !== null || generating}
                    onClick={() => handleRunEdit(action.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition-colors disabled:opacity-50 ${
                      targetsSelection
                        ? 'border-electric/50 bg-electric/10 text-electric hover:border-electric hover:bg-electric/20'
                        : 'border-line bg-surface text-ink-secondary hover:border-gold/60 hover:text-gold'
                    }`}
                  >
                    {isRunning && <Loader2 className="h-3 w-3 animate-spin" />}
                    <span>{action.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Editable Draft Fields or Live Preview */}
          {draftView === 'preview' ? (
            <div className="rounded-2xl border border-line bg-navy/60 p-6 sm:p-8">
              <span className="rounded-md border border-gold/40 bg-gold/10 px-2.5 py-1 font-mono text-xs text-gold">
                {draft.category}
              </span>
              <h1 className="mt-4 font-display text-2xl font-bold text-ink-primary sm:text-3xl">
                {draft.title}
              </h1>
              {draft.metaDescription && (
                <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                  {draft.metaDescription}
                </p>
              )}
              <div className="mt-6 border-t border-line pt-6">
                <MarkdownRenderer content={draft.content} />
              </div>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-8">
                <div>
                  <label
                    htmlFor="ai-draft-title"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-ink-secondary"
                  >
                    SEO Title
                  </label>
                  <input
                    id="ai-draft-title"
                    type="text"
                    value={draft.title}
                    onChange={(e) =>
                      setDraft((prev) => (prev ? { ...prev, title: e.target.value } : prev))
                    }
                    className="w-full rounded-xl border border-line bg-navy px-4 py-2.5 text-base font-semibold text-ink-primary focus:border-gold focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ai-draft-content"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-ink-secondary"
                  >
                    Editable Markdown Draft (highlight any section to edit selectively)
                  </label>
                  <textarea
                    id="ai-draft-content"
                    ref={contentTextareaRef}
                    rows={18}
                    value={draft.content}
                    onSelect={captureSelection}
                    onKeyUp={captureSelection}
                    onMouseUp={captureSelection}
                    onChange={(e) => {
                      setDraft((prev) => (prev ? { ...prev, content: e.target.value } : prev));
                      setSelectionRange(null);
                    }}
                    className="w-full resize-y rounded-xl border border-line bg-navy p-4 font-mono text-xs leading-relaxed text-ink-primary focus:border-gold focus:outline-none sm:text-sm"
                  />
                </div>
              </div>

              <div className="space-y-4 lg:col-span-4">
                <div>
                  <label
                    htmlFor="ai-draft-meta"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-ink-secondary"
                  >
                    Meta Description / Excerpt ({draft.metaDescription.length} chars)
                  </label>
                  <textarea
                    id="ai-draft-meta"
                    rows={4}
                    value={draft.metaDescription}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              metaDescription: e.target.value,
                              excerpt: e.target.value,
                            }
                          : prev
                      )
                    }
                    className="w-full resize-y rounded-xl border border-line bg-navy px-3.5 py-2.5 text-xs leading-relaxed text-ink-primary focus:border-gold focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ai-draft-category"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-ink-secondary"
                  >
                    Category
                  </label>
                  <input
                    id="ai-draft-category"
                    type="text"
                    value={draft.category}
                    onChange={(e) =>
                      setDraft((prev) => (prev ? { ...prev, category: e.target.value } : prev))
                    }
                    className="w-full rounded-xl border border-line bg-navy px-3.5 py-2.5 text-xs text-ink-primary focus:border-gold focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ai-draft-keywords"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-ink-secondary"
                  >
                    Suggested SEO Keywords
                  </label>
                  <input
                    id="ai-draft-keywords"
                    type="text"
                    value={draft.keywords.join(', ')}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              keywords: e.target.value
                                .split(',')
                                .map((k) => k.trim())
                                .filter(Boolean),
                            }
                          : prev
                      )
                    }
                    className="w-full rounded-xl border border-line bg-navy px-3.5 py-2 text-xs text-ink-primary focus:border-gold focus:outline-none"
                  />
                  {draft.keywords.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {draft.keywords.map((kw) => (
                        <span
                          key={kw}
                          className="rounded-md border border-electric/30 bg-electric/10 px-2 py-0.5 font-mono text-[10px] text-electric"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="ai-draft-tags"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-ink-secondary"
                  >
                    Suggested Tags
                  </label>
                  <input
                    id="ai-draft-tags"
                    type="text"
                    value={draft.tags.join(', ')}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              tags: e.target.value
                                .split(',')
                                .map((t) => t.trim())
                                .filter(Boolean),
                            }
                          : prev
                      )
                    }
                    className="w-full rounded-xl border border-line bg-navy px-3.5 py-2 text-xs text-ink-primary focus:border-gold focus:outline-none"
                  />
                  {draft.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {draft.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-line bg-obsidian px-2 py-0.5 font-mono text-[10px] text-ink-secondary"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
