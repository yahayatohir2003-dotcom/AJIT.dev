import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Layers,
  Lock,
  Target,
  UserCheck,
  X,
} from 'lucide-react';
import type { ProjectItem } from '../config/projects';
import { GitHubIcon } from './Icons';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

const isValidHttpUrl = (url: string): boolean => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [project, onClose]);

  return (
    <AnimatePresence>
      {project && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-obsidian/85 backdrop-blur-md"
            aria-hidden="true"
          />

          {/* Modal Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-navy shadow-2xl"
          >
            {/* Sticky Top Bar */}
            <div className="flex items-center justify-between gap-4 border-b border-line bg-navy/95 px-5 py-4 sm:px-7">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-xs font-medium text-gold">
                  PROJECT {project.index}
                </span>
                <span className="text-line">/</span>
                <span className="font-mono text-xs text-ink-secondary">
                  {project.category}
                </span>
                <span className="rounded-full border border-electric/35 bg-electric/10 px-2.5 py-0.5 font-mono text-[11px] text-electric">
                  {project.status}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close project details"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto p-5 sm:p-7">
              {/* Clean full-width screenshot */}
              <div className="overflow-hidden rounded-xl border border-line bg-obsidian">
                <img
                  src={project.image}
                  alt={project.imageAlt}
                  className="max-h-[420px] w-full object-contain object-top"
                />
              </div>

              {/* Title & Overview */}
              <div className="mt-7">
                <h3
                  id="project-modal-title"
                  className="font-display text-2xl font-bold text-ink-primary sm:text-3xl"
                >
                  {project.title}
                </h3>
                <p className="mt-1 font-mono text-xs uppercase tracking-[0.14em] text-gold">
                  {project.subtitle}
                </p>
                <p className="mt-4 text-base leading-relaxed text-ink-secondary">
                  {project.overview}
                </p>
              </div>

              {/* Structured Details Grid */}
              <div className="mt-7 grid gap-5 md:grid-cols-2">
                <div className="rounded-xl border border-line bg-surface/80 p-5">
                  <div className="flex items-center gap-2 text-gold">
                    <Target className="h-4 w-4" aria-hidden="true" />
                    <h4 className="font-mono text-xs font-semibold uppercase tracking-[0.14em]">
                      Problem Addressed
                    </h4>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                    {project.problemAddressed}
                  </p>
                </div>

                <div className="rounded-xl border border-line bg-surface/80 p-5">
                  <div className="flex items-center gap-2 text-electric">
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    <h4 className="font-mono text-xs font-semibold uppercase tracking-[0.14em]">
                      My Contribution
                    </h4>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                    {project.contribution}
                  </p>
                </div>
              </div>

              {/* Implemented Features */}
              <div className="mt-6 rounded-xl border border-line bg-surface/60 p-5">
                <div className="flex items-center gap-2 text-gold">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  <h4 className="font-mono text-xs font-semibold uppercase tracking-[0.14em]">
                    Verified Features &amp; Capabilities
                  </h4>
                </div>
                <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {project.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-secondary"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-gold"
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Technology Stack */}
              <div className="mt-6">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-ink-secondary">
                  Technology Stack
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {project.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg border border-line bg-surface px-3 py-1.5 font-mono text-xs text-ink-primary"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              {/* Conditional Action Links — never render broken placeholders */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
                <div className="flex flex-wrap items-center gap-3">
                  {isValidHttpUrl(project.liveDemoUrl) && (
                    <a
                      href={project.liveDemoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-sm font-semibold text-obsidian transition-colors hover:bg-gold-light"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      <span>Live Demo</span>
                    </a>
                  )}

                  {isValidHttpUrl(project.githubUrl) && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-medium text-ink-primary transition-colors hover:border-gold/60 hover:text-gold"
                    >
                      <GitHubIcon className="h-4 w-4" />
                      <span>View Repository</span>
                    </a>
                  )}

                  {!isValidHttpUrl(project.githubUrl) && !isValidHttpUrl(project.liveDemoUrl) && (
                    <div className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface/70 px-4 py-2.5 text-xs text-ink-secondary">
                      <Lock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                      <span>
                        Source code &amp; live walkthrough available upon request.
                      </span>
                    </div>
                  )}
                </div>

                <a
                  href="#contact"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-gold transition-colors hover:text-gold-light"
                >
                  <span>Discuss this project</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
