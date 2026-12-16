import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Mail, Share2, X } from 'lucide-react';
import {
  buildSocialShareLinks,
  type ArticleSharePayload,
} from '../utils/shareUtils';
import {
  FacebookIcon,
  LinkedInIcon,
  TelegramIcon,
  WhatsAppIcon,
  XSocialIcon,
} from './Icons';

interface ShareArticleModalProps {
  open: boolean;
  article: ArticleSharePayload;
  onClose: () => void;
}

export function ShareArticleModal({
  open,
  article,
  onClose,
}: ShareArticleModalProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const links = buildSocialShareLinks(article);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const handleCopy = async () => {
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(links.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopyError(true);
    }
  };

  const destinations = [
    {
      name: 'WhatsApp',
      href: links.whatsapp,
      icon: <WhatsAppIcon className="h-4 w-4" />,
      external: true,
    },
    {
      name: 'Facebook',
      href: links.facebook,
      icon: <FacebookIcon className="h-4 w-4" />,
      external: true,
    },
    {
      name: 'LinkedIn',
      href: links.linkedin,
      icon: <LinkedInIcon className="h-4 w-4" />,
      external: true,
    },
    {
      name: 'X',
      href: links.x,
      icon: <XSocialIcon className="h-4 w-4" />,
      external: true,
    },
    {
      name: 'Telegram',
      href: links.telegram,
      icon: <TelegramIcon className="h-4 w-4" />,
      external: true,
    },
    {
      name: 'Email',
      href: links.email,
      icon: <Mail className="h-4 w-4" aria-hidden="true" />,
      external: false,
    },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-obsidian/85 backdrop-blur-md"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-line bg-navy p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/35 bg-gold/10 text-gold">
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold">
                    Share Insight
                  </p>
                  <h2
                    id="share-modal-title"
                    className="font-display text-lg font-semibold text-ink-primary"
                  >
                    Share This Article
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close share dialog"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-line bg-obsidian/70 p-3.5">
              <p className="line-clamp-2 font-display text-sm font-semibold text-ink-primary">
                {article.title}
              </p>
              {article.excerpt && (
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                  {article.excerpt}
                </p>
              )}
            </div>

            {/* Social Sharing Grid */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {destinations.map((dest) => (
                <a
                  key={dest.name}
                  href={dest.href}
                  target={dest.external ? '_blank' : undefined}
                  rel={dest.external ? 'noopener noreferrer' : undefined}
                  className="group flex items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 py-3 text-xs font-medium text-ink-primary transition-all duration-200 hover:border-gold/60 hover:text-gold"
                >
                  <span className="text-ink-secondary transition-colors group-hover:text-gold">
                    {dest.icon}
                  </span>
                  <span>{dest.name}</span>
                </a>
              ))}
            </div>

            {/* Canonical Article Link + Copy */}
            <div className="mt-5 border-t border-line pt-4">
              <label
                htmlFor="share-canonical-url"
                className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-secondary"
              >
                Article Link
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="share-canonical-url"
                  type="text"
                  readOnly
                  value={links.url}
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-w-0 flex-1 rounded-xl border border-line bg-obsidian px-3 py-2.5 font-mono text-xs text-ink-secondary focus:border-gold focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gold px-4 py-2.5 text-xs font-semibold text-obsidian transition-colors hover:bg-gold-light"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              {copyError && (
                <p className="mt-1.5 text-xs text-amber-300">
                  Clipboard permission blocked—please select and copy the URL above manually.
                </p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
