import { useState } from 'react';
import { motion } from 'framer-motion';
import { Award, Briefcase, GraduationCap, MapPin } from 'lucide-react';
import { timelineEntries, type TimelineEntry } from '../config/portfolioData';
import { SectionHeader } from './SectionHeader';

type FilterType = 'all' | TimelineEntry['type'];

const filterOptions: { id: FilterType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'experience', label: 'Experience' },
  { id: 'education', label: 'Education' },
  { id: 'leadership', label: 'Leadership' },
];

function getTimelineIcon(type: TimelineEntry['type']) {
  switch (type) {
    case 'experience':
      return <Briefcase className="h-4 w-4 text-gold" aria-hidden="true" />;
    case 'education':
      return <GraduationCap className="h-4 w-4 text-electric" aria-hidden="true" />;
    case 'leadership':
      return <Award className="h-4 w-4 text-gold" aria-hidden="true" />;
  }
}

export function Experience() {
  const [filter, setFilter] = useState<FilterType>('all');

  const filteredEntries =
    filter === 'all'
      ? timelineEntries
      : timelineEntries.filter((entry) => entry.type === filter);

  return (
    <section id="experience" className="relative border-t border-line/70 py-24 lg:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeader
            kicker="04 / Journey"
            title="Experience, Education & Leadership."
            description="Academic excellence at CUSTECH, practical IT and software training, and active student leadership."
          />

          {/* Subtle Filter Controls */}
          <div
            role="tablist"
            aria-label="Filter timeline entries"
            className="inline-flex w-fit flex-wrap items-center gap-1.5 rounded-xl border border-line bg-navy/80 p-1.5"
          >
            {filterOptions.map((option) => {
              const active = filter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(option.id)}
                  className={`rounded-lg px-3.5 py-1.5 font-mono text-xs font-medium transition-all duration-200 ${
                    active
                      ? 'bg-gold text-obsidian'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Vertical Timeline */}
        <div className="relative mt-14 pl-7 sm:pl-10">
          {/* Vertical Spine */}
          <div
            aria-hidden="true"
            className="absolute bottom-2 left-2.5 top-2 w-px bg-gradient-to-b from-gold/80 via-line to-transparent sm:left-4"
          />

          <div className="space-y-7">
            {filteredEntries.map((entry, idx) => (
              <motion.article
                key={entry.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.35,
                  delay: idx * 0.04,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative"
              >
                {/* Node Dot */}
                <span
                  aria-hidden="true"
                  className={`absolute -left-[25px] top-6 flex h-5 w-5 items-center justify-center rounded-full border-2 bg-obsidian sm:-left-[33px] ${
                    entry.type === 'education'
                      ? 'border-electric'
                      : 'border-gold'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      entry.type === 'education' ? 'bg-electric' : 'bg-gold'
                    }`}
                  />
                </span>

                {/* Timeline Card */}
                <div className="rounded-2xl border border-line bg-surface p-6 transition-colors duration-200 hover:border-gold/45 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-navy">
                        {getTimelineIcon(entry.type)}
                      </span>
                      <span className="font-mono text-xs font-medium text-gold">
                        {entry.period}
                      </span>
                      {entry.badge && (
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${
                            entry.type === 'education'
                              ? 'border-electric/35 bg-electric/10 text-electric'
                              : 'border-gold/35 bg-gold/10 text-gold'
                          }`}
                        >
                          {entry.badge}
                        </span>
                      )}
                    </div>

                    {entry.location && (
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {entry.location}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-4 font-display text-xl font-semibold text-ink-primary">
                    {entry.title}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-ink-secondary">
                    {entry.organization}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                    {entry.description}
                  </p>

                  <ul className="mt-4 space-y-2 border-t border-line/70 pt-4">
                    {entry.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-secondary"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold/80"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
