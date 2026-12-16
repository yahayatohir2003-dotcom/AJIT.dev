import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Calendar, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Article } from '../types/blog';
import { formatArticleDate } from '../utils/articleFormat';

interface ArticleCardProps {
  article: Article;
  index?: number;
}

export function ArticleCard({ article, index = 0 }: ArticleCardProps) {
  const displayDate = formatArticleDate(article.published_at || article.created_at);

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{
        duration: 0.45,
        delay: (index % 3) * 0.06,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-gold/55 hover:shadow-card"
    >
      {/* Featured Image or Architectural Fallback */}
      <Link
        to={`/insights/${article.slug}`}
        className="relative block aspect-[16/9] overflow-hidden border-b border-line bg-obsidian"
        aria-label={`Read ${article.title}`}
      >
        {article.featured_image_url ? (
          <img
            src={article.featured_image_url}
            alt={article.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="relative flex h-full w-full items-center justify-center bg-navy bg-architectural-grid">
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/35 bg-gold/10 text-gold">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-secondary">
                AJIT.dev Insights
              </span>
            </div>
          </div>
        )}

        <div className="absolute left-3.5 top-3.5">
          <span className="rounded-md border border-line/90 bg-obsidian/85 px-2.5 py-1 font-mono text-[11px] font-medium text-gold backdrop-blur-sm">
            {article.category}
          </span>
        </div>
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-ink-secondary">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              {displayDate}
            </span>
            <span className="text-line">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-electric" aria-hidden="true" />
              {article.reading_time_minutes} min read
            </span>
          </div>

          <h3 className="mt-3 font-display text-lg font-semibold leading-snug text-ink-primary transition-colors duration-200 group-hover:text-gold sm:text-xl">
            <Link to={`/insights/${article.slug}`}>{article.title}</Link>
          </h3>

          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-ink-secondary">
            {article.excerpt}
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-line/80 pt-4">
          <Link
            to={`/insights/${article.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gold transition-colors hover:text-gold-light"
          >
            <span>Read More</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>

          {article.tags.length > 0 && (
            <span className="font-mono text-[11px] text-ink-secondary">
              #{article.tags[0]}
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
