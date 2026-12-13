import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, ExternalLink, Eye } from 'lucide-react';
import { projects, type ProjectItem } from '../config/projects';
import { GitHubIcon } from './Icons';
import { ProjectModal } from './ProjectModal';
import { SectionHeader } from './SectionHeader';

const isValidHttpUrl = (url: string): boolean => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export function Projects() {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  return (
    <section id="projects" className="relative border-t border-line/70 bg-navy/40 py-24 lg:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeader
          kicker="03 / Selected Work"
          title="Featured Software Projects."
          description="Real applications and institutional systems I have designed, developed, and contributed to—presented with authentic project interfaces."
        />

        <div className="mt-14 grid gap-7 lg:grid-cols-2">
          {projects.map((project, idx) => {
            const isCapstoneWide = idx === projects.length - 1;
            const hasGithub = isValidHttpUrl(project.githubUrl);
            const hasDemo = isValidHttpUrl(project.liveDemoUrl);

            return (
              <motion.article
                key={project.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.05 }}
                transition={{
                  duration: 0.5,
                  delay: (idx % 2) * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                onClick={() => setSelectedProject(project)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedProject(project);
                  }
                }}
                aria-label={`View details for ${project.title}`}
                className={`group cursor-pointer overflow-hidden rounded-2xl border border-line bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-gold/55 hover:shadow-card focus-visible:border-gold ${
                  isCapstoneWide ? 'lg:col-span-2 lg:grid lg:grid-cols-12' : 'flex flex-col'
                }`}
              >
                {/* Screenshot Column with Architectural Top Bar (zero badge overlap) */}
                <div
                  className={`flex flex-col overflow-hidden border-b border-line bg-obsidian ${
                    isCapstoneWide
                      ? 'lg:col-span-7 lg:border-b-0 lg:border-r'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 border-b border-line/80 bg-navy/95 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-gold">
                        PROJECT {project.index}
                      </span>
                      <span className="text-line">/</span>
                      <span className="truncate font-mono text-[11px] text-ink-secondary">
                        {project.category}
                      </span>
                    </div>
                    <span className="shrink-0 rounded-md border border-line bg-obsidian/90 px-2 py-0.5 font-mono text-[10px] text-ink-primary">
                      {project.status}
                    </span>
                  </div>

                  <div
                    className={`relative overflow-hidden bg-obsidian ${
                      isCapstoneWide
                        ? 'aspect-[16/9] lg:flex-1'
                        : 'aspect-[16/8.6]'
                    }`}
                  >
                    <img
                      src={project.image}
                      alt={project.imageAlt}
                      loading="lazy"
                      className="h-full w-full object-cover object-left-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                </div>

                {/* Card Content */}
                <div
                  className={`flex flex-1 flex-col justify-between p-6 sm:p-7 ${
                    isCapstoneWide ? 'lg:col-span-5' : ''
                  }`}
                >
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-electric">
                      {project.category}
                    </p>
                    <h3 className="mt-2 font-display text-xl font-semibold text-ink-primary transition-colors duration-200 group-hover:text-gold sm:text-2xl">
                      {project.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                      {project.shortDescription}
                    </p>

                    {/* Technology Badges */}
                    <div className="mt-5 flex flex-wrap gap-2">
                      {project.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-line bg-navy/90 px-2.5 py-1 font-mono text-[11px] text-ink-secondary transition-colors duration-200 group-hover:border-line/90 group-hover:text-ink-primary"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-line/80 pt-5">
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-gold transition-colors group-hover:text-gold-light">
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      <span>View Details</span>
                      <ArrowUpRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </span>

                    {(hasGithub || hasDemo) && (
                      <div
                        className="flex items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {hasGithub && (
                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${project.title} GitHub repository`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-navy text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold"
                          >
                            <GitHubIcon className="h-4 w-4" />
                          </a>
                        )}
                        {hasDemo && (
                          <a
                            href={project.liveDemoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${project.title} live demo`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-navy text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </section>
  );
}
