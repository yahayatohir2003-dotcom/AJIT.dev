import { useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bold,
  Calendar,
  Clock,
  Code,
  Eye,
  FileEdit,
  Globe,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  Loader2,
  Quote,
  Save,
  Trash2,
} from 'lucide-react';
import { siteConfig } from '../../config/siteConfig';
import {
  deleteFeaturedImage,
  uploadFeaturedImage,
} from '../../services/blogService';
import {
  DEFAULT_ARTICLE_CATEGORIES,
  type Article,
  type ArticleFormPayload,
  type ArticleStatus,
} from '../../types/blog';
import {
  estimateReadingTime,
  formatArticleDate,
  parseTagsInput,
  slugify,
  toDateTimeLocalValue,
} from '../../utils/articleFormat';
import { MarkdownRenderer } from '../MarkdownRenderer';

interface ArticleEditorProps {
  article: Article | null;
  initialDraft?: Partial<ArticleFormPayload> | null;
  onSave: (payload: ArticleFormPayload, existingId: string | null) => Promise<void>;
  onCancel: () => void;
}

export function ArticleEditor({
  article,
  initialDraft = null,
  onSave,
  onCancel,
}: ArticleEditorProps) {
  const isEditing = Boolean(article);
  const seedCategory = article?.category ?? initialDraft?.category ?? DEFAULT_ARTICLE_CATEGORIES[0];
  const isCustomSeedCategory =
    Boolean(seedCategory) &&
    !(DEFAULT_ARTICLE_CATEGORIES as readonly string[]).includes(seedCategory);

  const [title, setTitle] = useState(article?.title ?? initialDraft?.title ?? '');
  const [slug, setSlug] = useState(article?.slug ?? initialDraft?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(article));
  const [excerpt, setExcerpt] = useState(article?.excerpt ?? initialDraft?.excerpt ?? '');
  const [content, setContent] = useState(article?.content ?? initialDraft?.content ?? '');
  const [category, setCategory] = useState(
    isCustomSeedCategory ? DEFAULT_ARTICLE_CATEGORIES[0] : seedCategory
  );
  const [customCategory, setCustomCategory] = useState(
    isCustomSeedCategory ? seedCategory : ''
  );
  const [tagsRaw, setTagsRaw] = useState(
    (article?.tags ?? initialDraft?.tags ?? []).join(', ')
  );
  const [publishedAtLocal, setPublishedAtLocal] = useState(
    toDateTimeLocalValue(article?.published_at ?? new Date().toISOString())
  );
  const [featuredImageUrl, setFeaturedImageUrl] = useState<string | null>(
    article?.featured_image_url ?? null
  );
  const [featuredImagePath, setFeaturedImagePath] = useState<string | null>(
    article?.featured_image_path ?? null
  );

  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingTarget, setSavingTarget] = useState<ArticleStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resolvedCategory = customCategory.trim() || category;
  const parsedTags = parseTagsInput(tagsRaw);
  const readingTime = estimateReadingTime(content);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const insertMarkdown = (before: string, after = '', placeholder = '') => {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const updated =
      content.slice(0, start) + before + selected + after + content.slice(end);
    setContent(updated);
    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + before.length + selected.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setError(null);
    const previousPath = featuredImagePath;

    try {
      const uploaded = await uploadFeaturedImage(file);
      setFeaturedImageUrl(uploaded.publicUrl);
      setFeaturedImagePath(uploaded.path);
      if (previousPath && previousPath !== article?.featured_image_path) {
        await deleteFeaturedImage(previousPath).catch(() => {});
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to upload featured image.'
      );
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveImage = async () => {
    const pathToDelete = featuredImagePath;
    setFeaturedImageUrl(null);
    setFeaturedImagePath(null);
    if (pathToDelete && pathToDelete !== article?.featured_image_path) {
      await deleteFeaturedImage(pathToDelete).catch(() => {});
    }
  };

  const handleSubmitStatus = async (targetStatus: ArticleStatus) => {
    if (savingTarget !== null || uploadingImage) return;

    const cleanTitle = title.trim();
    const cleanSlug = slugify(slug || cleanTitle);
    const cleanExcerpt = excerpt.trim();
    const cleanContent = content.trim();

    if (cleanTitle.length < 3) {
      setError('Please enter an article title (at least 3 characters).');
      return;
    }
    if (!cleanSlug) {
      setError('Please enter a valid URL slug (letters, numbers, and hyphens).');
      return;
    }
    if (targetStatus === 'published' && cleanExcerpt.length < 10) {
      setError('Please provide a short excerpt (at least 10 characters) before publishing.');
      return;
    }
    if (targetStatus === 'published' && cleanContent.length < 20) {
      setError('Please write article content (at least 20 characters) before publishing.');
      return;
    }

    let publishedIso: string | null = null;
    if (publishedAtLocal) {
      const parsedDate = new Date(publishedAtLocal);
      if (!Number.isNaN(parsedDate.getTime())) {
        publishedIso = parsedDate.toISOString();
      }
    }
    if (targetStatus === 'published' && !publishedIso) {
      publishedIso = new Date().toISOString();
    }

    setError(null);
    setSavingTarget(targetStatus);

    try {
      const payload: ArticleFormPayload = {
        title: cleanTitle,
        slug: cleanSlug,
        excerpt: cleanExcerpt,
        content: cleanContent,
        featured_image_url: featuredImageUrl,
        featured_image_path: featuredImagePath,
        category: resolvedCategory || DEFAULT_ARTICLE_CATEGORIES[0],
        tags: parsedTags,
        status: targetStatus,
        published_at: publishedIso,
        reading_time_minutes: estimateReadingTime(cleanContent),
        author_name: siteConfig.name,
      };
      await onSave(payload, article?.id ?? null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save article.');
    } finally {
      setSavingTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Editor Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-navy text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold"
            aria-label="Back to articles list"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-gold">
              {isEditing ? 'Edit Article' : 'New Article'}
            </p>
            <h2 className="font-display text-lg font-semibold text-ink-primary sm:text-xl">
              {title.trim() || 'Untitled Insight'}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Write / Preview Switcher */}
          <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-navy p-1">
            <button
              type="button"
              onClick={() => setMode('write')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs transition-colors ${
                mode === 'write'
                  ? 'bg-gold font-semibold text-obsidian'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Write</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs transition-colors ${
                mode === 'preview'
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
            disabled={savingTarget !== null || uploadingImage}
            onClick={() => handleSubmitStatus('draft')}
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-navy px-4 py-2 text-xs font-semibold text-ink-primary transition-colors hover:border-gold/60 hover:text-gold disabled:opacity-50"
          >
            {savingTarget === 'draft' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{article?.status === 'published' ? 'Unpublish to Draft' : 'Save Draft'}</span>
          </button>

          <button
            type="button"
            disabled={savingTarget !== null || uploadingImage}
            onClick={() => handleSubmitStatus('published')}
            className="inline-flex items-center gap-2 rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-obsidian transition-colors hover:bg-gold-light disabled:opacity-50"
          >
            {savingTarget === 'published' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{article?.status === 'published' ? 'Update Published' : 'Publish Article'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          <p>{error}</p>
        </div>
      )}

      {mode === 'preview' ? (
        /* Live Article Preview matching public ArticleDetailPage */
        <div className="mx-auto max-w-4xl rounded-2xl border border-line bg-navy/60 p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-md border border-gold/40 bg-gold/10 px-3 py-1 font-mono text-xs font-medium text-gold">
              {resolvedCategory}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary">
              <Calendar className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              {formatArticleDate(
                publishedAtLocal ? new Date(publishedAtLocal).toISOString() : new Date().toISOString()
              )}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary">
              <Clock className="h-3.5 w-3.5 text-electric" aria-hidden="true" />
              {readingTime} min read
            </span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold text-ink-primary sm:text-4xl">
            {title.trim() || 'Untitled Insight'}
          </h1>

          {excerpt.trim() && (
            <p className="mt-3 text-base leading-relaxed text-ink-secondary">{excerpt}</p>
          )}

          <div className="mt-5 flex items-center gap-3 border-y border-line/80 py-3.5">
            <img
              src={siteConfig.profileImage}
              alt={siteConfig.name}
              className="h-9 w-9 rounded-full border border-gold/40 object-cover object-top"
            />
            <div>
              <p className="font-display text-sm font-semibold text-ink-primary">
                {siteConfig.name}
              </p>
              <p className="font-mono text-[11px] text-ink-secondary">
                Preview Mode · /insights/{slugify(slug || title) || 'article-slug'}
              </p>
            </div>
          </div>

          {featuredImageUrl && (
            <div className="mt-7 overflow-hidden rounded-xl border border-line bg-obsidian">
              <img
                src={featuredImageUrl}
                alt={title || 'Featured cover'}
                className="max-h-[420px] w-full object-cover"
              />
            </div>
          )}

          <div className="mt-8">
            {content.trim() ? (
              <MarkdownRenderer content={content} />
            ) : (
              <p className="italic text-ink-secondary">No article body content yet.</p>
            )}
          </div>

          {parsedTags.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2 border-t border-line pt-5">
              {parsedTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg border border-line bg-obsidian px-3 py-1 font-mono text-xs text-ink-secondary"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Editor Form Grid */
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Primary Content Column */}
          <div className="space-y-5 rounded-2xl border border-line bg-surface p-6 lg:col-span-8">
            <div>
              <label
                htmlFor="editor-title"
                className="mb-2 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
              >
                Article Title
              </label>
              <input
                id="editor-title"
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Designing Role-Based Hospital Systems with Python & MySQL"
                className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-base font-medium text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="editor-slug"
                className="mb-2 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
              >
                URL Slug (/insights/slug)
              </label>
              <input
                id="editor-slug"
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                onBlur={() => setSlug((prev) => slugify(prev))}
                placeholder="designing-role-based-hospital-systems"
                className="w-full rounded-xl border border-line bg-navy/90 px-4 py-2.5 font-mono text-xs text-electric placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="editor-excerpt"
                className="mb-2 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
              >
                Short Excerpt
              </label>
              <textarea
                id="editor-excerpt"
                rows={3}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="A concise 1–2 sentence summary shown on article cards and search results..."
                className="w-full resize-y rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
              />
            </div>

            {/* Markdown Content Editor + Toolbar */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="editor-content"
                  className="font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                >
                  Article Content (Markdown)
                </label>
                <span className="font-mono text-[11px] text-gold">
                  Est. {readingTime} min read
                </span>
              </div>

              <div className="mb-2 flex flex-wrap items-center gap-1 rounded-xl border border-line bg-navy p-1.5">
                {[
                  {
                    label: 'H2',
                    icon: <Heading2 className="h-3.5 w-3.5" />,
                    action: () => insertMarkdown('\n## ', '\n', 'Section Heading'),
                  },
                  {
                    label: 'H3',
                    icon: <Heading3 className="h-3.5 w-3.5" />,
                    action: () => insertMarkdown('\n### ', '\n', 'Subheading'),
                  },
                  {
                    label: 'Bold',
                    icon: <Bold className="h-3.5 w-3.5" />,
                    action: () => insertMarkdown('**', '**', 'bold text'),
                  },
                  {
                    label: 'Italic',
                    icon: <Italic className="h-3.5 w-3.5" />,
                    action: () => insertMarkdown('*', '*', 'italic text'),
                  },
                  {
                    label: 'Code',
                    icon: <Code className="h-3.5 w-3.5" />,
                    action: () => insertMarkdown('\n```ts\n', '\n```\n', '// code snippet'),
                  },
                  {
                    label: 'Quote',
                    icon: <Quote className="h-3.5 w-3.5" />,
                    action: () => insertMarkdown('\n> ', '\n', 'Key engineering takeaway'),
                  },
                  {
                    label: 'List',
                    icon: <List className="h-3.5 w-3.5" />,
                    action: () => insertMarkdown('\n- ', '\n', 'List item'),
                  },
                  {
                    label: 'Link',
                    icon: <LinkIcon className="h-3.5 w-3.5" />,
                    action: () => insertMarkdown('[', '](https://example.com)', 'link label'),
                  },
                ].map((tool) => (
                  <button
                    key={tool.label}
                    type="button"
                    onClick={tool.action}
                    title={tool.label}
                    aria-label={`Insert ${tool.label}`}
                    className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 font-mono text-[11px] text-ink-secondary transition-colors hover:bg-surface hover:text-gold"
                  >
                    {tool.icon}
                    <span className="hidden sm:inline">{tool.label}</span>
                  </button>
                ))}
              </div>

              <textarea
                id="editor-content"
                ref={textareaRef}
                rows={16}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your article in Markdown... Use ## for headings, **bold**, `inline code`, fenced ```code blocks```, and - lists."
                className="w-full resize-y rounded-xl border border-line bg-navy/90 p-4 font-mono text-xs leading-relaxed text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none sm:text-sm"
              />
            </div>
          </div>

          {/* Metadata & Featured Image Sidebar */}
          <div className="space-y-5 lg:col-span-4">
            {/* Featured Image Card */}
            <div className="rounded-2xl border border-line bg-surface p-5">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-gold">
                Featured Image
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                Stored securely in Supabase Storage (JPEG, PNG, WebP, AVIF · max 5 MB).
              </p>

              {featuredImageUrl ? (
                <div className="mt-4 space-y-3">
                  <div className="overflow-hidden rounded-xl border border-line bg-obsidian">
                    <img
                      src={featuredImageUrl}
                      alt="Featured cover preview"
                      className="aspect-[16/9] w-full object-cover"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-navy px-3 py-2 text-xs font-medium text-ink-primary hover:border-gold/60 hover:text-gold disabled:opacity-50"
                    >
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Replace</span>
                    </button>
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={handleRemoveImage}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-navy/70 px-4 py-8 text-center transition-colors hover:border-gold/60 hover:text-gold disabled:opacity-50"
                >
                  {uploadingImage ? (
                    <>
                      <Loader2 className="h-6 w-6 animate-spin text-gold" />
                      <span className="font-mono text-xs text-ink-secondary">
                        Uploading image...
                      </span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="h-6 w-6 text-gold" aria-hidden="true" />
                      <span className="text-xs font-medium text-ink-primary">
                        Click to upload featured image
                      </span>
                      <span className="font-mono text-[10px] text-ink-secondary">
                        Recommended 16:9 · up to 5 MB
                      </span>
                    </>
                  )}
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleImageFileChange}
                className="hidden"
              />
            </div>

            {/* Taxonomy & Publication Date Card */}
            <div className="space-y-4 rounded-2xl border border-line bg-surface p-5">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-gold">
                Publishing Settings
              </p>

              <div>
                <label
                  htmlFor="editor-category"
                  className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-ink-secondary"
                >
                  Category
                </label>
                <select
                  id="editor-category"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setCustomCategory('');
                  }}
                  className="w-full rounded-xl border border-line bg-navy/90 px-3.5 py-2.5 text-sm text-ink-primary focus:border-gold focus:outline-none"
                >
                  {DEFAULT_ARTICLE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="editor-custom-category"
                  className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-ink-secondary"
                >
                  Or Custom Category (optional)
                </label>
                <input
                  id="editor-custom-category"
                  type="text"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Overrides dropdown if filled"
                  className="w-full rounded-xl border border-line bg-navy/90 px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="editor-tags"
                  className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-ink-secondary"
                >
                  Tags (comma-separated)
                </label>
                <input
                  id="editor-tags"
                  type="text"
                  value={tagsRaw}
                  onChange={(e) => setTagsRaw(e.target.value)}
                  placeholder="python, fastapi, networking, security"
                  className="w-full rounded-xl border border-line bg-navy/90 px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-secondary/60 focus:border-gold focus:outline-none"
                />
                {parsedTags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {parsedTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-line bg-obsidian px-2 py-0.5 font-mono text-[11px] text-ink-secondary"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="editor-published-at"
                  className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-ink-secondary"
                >
                  Publication Date
                </label>
                <input
                  id="editor-published-at"
                  type="datetime-local"
                  value={publishedAtLocal}
                  onChange={(e) => setPublishedAtLocal(e.target.value)}
                  className="w-full rounded-xl border border-line bg-navy/90 px-3.5 py-2.5 font-mono text-xs text-ink-primary focus:border-gold focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
