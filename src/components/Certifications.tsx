import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  BadgeCheck,
  Calendar,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  achievements,
  certifications,
  type CertificationItem,
} from '../config/portfolioData';
import { SectionHeader } from './SectionHeader';

export function Certifications() {
  const [activeCert, setActiveCert] = useState<CertificationItem | null>(null);
  const [certViewMode, setCertViewMode] = useState<'verified' | 'pdf'>('verified');

  useEffect(() => {
    if (!activeCert) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveCert(null);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeCert]);

  return (
    <section
      id="certifications"
      className="relative border-t border-line/70 bg-navy/40 py-24 lg:py-32"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeader
          kicker="05 / Credentials"
          title="Certifications & Achievements."
          description="Verified technical certifications and documented academic, hackathon, and leadership milestones."
        />

        {/* Certifications */}
        <div className="mt-14">
          <div className="mb-5 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-gold">
            <BadgeCheck className="h-4 w-4" aria-hidden="true" />
            <span>Technical Certifications</span>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {certifications.map((cert, idx) => (
              <motion.article
                key={cert.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.05 }}
                transition={{
                  duration: 0.45,
                  delay: idx * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-6 transition-colors duration-200 hover:border-gold/50 sm:p-7"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md border border-electric/35 bg-electric/10 px-2.5 py-1 font-mono text-[11px] font-medium text-electric">
                      {cert.issuer}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary">
                      <Calendar className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                      {cert.date}
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-xl font-semibold text-ink-primary">
                    {cert.title}
                  </h3>
                  {cert.institution && (
                    <p className="mt-1 text-xs text-ink-secondary">
                      Offered via {cert.institution}
                      {cert.instructor ? ` · Instructor: ${cert.instructor}` : ''}
                    </p>
                  )}

                  <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                    {cert.summary}
                  </p>
                </div>

                {/* Certificate Document Status / Actions */}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line/80 pt-5">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-secondary">
                    <FileText className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                    {cert.verifiedSource}
                  </span>

                  {cert.pdfUrl ? (
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveCert(cert)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-3.5 py-2 text-xs font-semibold text-obsidian transition-colors hover:bg-gold-light"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View Certificate</span>
                      </button>
                      <a
                        href={cert.pdfUrl}
                        download
                        aria-label={`Download ${cert.title} PDF`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-navy text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  ) : (
                    <span className="rounded-lg border border-line bg-navy/80 px-3 py-1.5 font-mono text-[11px] text-ink-secondary">
                      Verified on CV
                    </span>
                  )}
                </div>
              </motion.article>
            ))}
          </div>
        </div>

        {/* Verified Achievements & Leadership Area */}
        <div className="mt-16">
          <div className="mb-5 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-gold">
            <Trophy className="h-4 w-4" aria-hidden="true" />
            <span>Achievements &amp; Leadership</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {achievements.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.05 }}
                transition={{
                  duration: 0.4,
                  delay: idx * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="rounded-xl border border-line bg-surface/90 p-5 transition-colors duration-200 hover:border-gold/45"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                      item.category === 'Academic'
                        ? 'border-gold/40 bg-gold/10 text-gold'
                        : item.category === 'Hackathon'
                        ? 'border-electric/40 bg-electric/10 text-electric'
                        : 'border-line bg-navy text-ink-primary'
                    }`}
                  >
                    {item.category === 'Academic' && (
                      <Award className="h-3 w-3" aria-hidden="true" />
                    )}
                    {item.category === 'Hackathon' && (
                      <Trophy className="h-3 w-3" aria-hidden="true" />
                    )}
                    {item.category === 'Leadership' && (
                      <Users className="h-3 w-3" aria-hidden="true" />
                    )}
                    {item.category}
                  </span>
                </div>

                <h4 className="mt-3.5 font-display text-base font-semibold text-ink-primary">
                  {item.title}
                </h4>
                <p className="mt-1 font-mono text-[11px] text-gold/90">
                  {item.organization}
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                  {item.detail}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Certificate Viewer Modal */}
      <AnimatePresence>
        {activeCert && activeCert.pdfUrl && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="certificate-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveCert(null)}
              className="fixed inset-0 bg-obsidian/85 backdrop-blur-md"
              aria-hidden="true"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-navy shadow-2xl"
            >
              <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
                <div>
                  <h3
                    id="certificate-modal-title"
                    className="font-display text-base font-semibold text-ink-primary sm:text-lg"
                  >
                    {activeCert.issuer} — {activeCert.title}
                  </h3>
                  <p className="font-mono text-xs text-ink-secondary">
                    Completed {activeCert.date}
                    {activeCert.institution ? ` · ${activeCert.institution}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={activeCert.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:border-gold/60 hover:text-gold"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Open PDF</span>
                  </a>
                  <a
                    href={activeCert.pdfUrl}
                    download
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-3 py-1.5 text-xs font-semibold text-obsidian transition-colors hover:bg-gold-light"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Download</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setActiveCert(null)}
                    aria-label="Close certificate viewer"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:border-gold/60 hover:text-gold"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-b border-line/70 bg-obsidian/70 px-5 py-2.5">
                <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-navy p-1">
                  <button
                    type="button"
                    onClick={() => setCertViewMode('verified')}
                    className={`rounded-md px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                      certViewMode === 'verified'
                        ? 'bg-gold text-obsidian'
                        : 'text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    Certificate Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setCertViewMode('pdf')}
                    className={`rounded-md px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                      certViewMode === 'pdf'
                        ? 'bg-gold text-obsidian'
                        : 'text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    Native PDF
                  </button>
                </div>
                <span className="font-mono text-[11px] text-ink-secondary">
                  cisco-python.pdf
                </span>
              </div>

              <div className="flex-1 overflow-y-auto bg-obsidian">
                {certViewMode === 'verified' ? (
                  <div className="flex h-full items-center justify-center p-6 sm:p-10">
                    <div className="w-full max-w-2xl rounded-2xl border border-gold/40 bg-navy p-8 text-center shadow-card sm:p-10">
                      <p className="font-mono text-xs uppercase tracking-[0.22em] text-electric">
                        {activeCert.issuer}
                      </p>
                      <p className="mt-5 text-sm text-ink-secondary">
                        This certificate is awarded to
                      </p>
                      <p className="mt-2 font-display text-3xl font-bold text-ink-primary sm:text-4xl">
                        Yahaya Tohir
                      </p>
                      <p className="mt-4 text-sm text-ink-secondary">
                        for successfully completing
                      </p>
                      <p className="mt-2 font-display text-2xl font-semibold text-gold">
                        {activeCert.title}
                      </p>
                      {activeCert.institution && (
                        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-secondary">
                          offered by {activeCert.institution} through the {activeCert.issuer}{' '}
                          program.
                        </p>
                      )}
                      <div className="mt-8 grid gap-4 border-t border-line pt-6 text-left sm:grid-cols-2">
                        <div>
                          <p className="font-mono text-[11px] uppercase tracking-wider text-ink-secondary">
                            Instructor
                          </p>
                          <p className="mt-1 text-sm font-semibold text-ink-primary">
                            {activeCert.instructor || 'Cisco Networking Academy'}
                          </p>
                          {activeCert.institution && (
                            <p className="text-xs text-ink-secondary">{activeCert.institution}</p>
                          )}
                        </div>
                        <div className="sm:text-right">
                          <p className="font-mono text-[11px] uppercase tracking-wider text-ink-secondary">
                            Completion Date
                          </p>
                          <p className="mt-1 font-mono text-sm font-semibold text-gold">
                            {activeCert.date}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <iframe
                    src={`${activeCert.pdfUrl}#view=FitH`}
                    title={`${activeCert.title} Certificate PDF`}
                    className="h-full w-full border-0"
                  />
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
