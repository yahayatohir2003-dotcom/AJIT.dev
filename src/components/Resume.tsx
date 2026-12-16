import { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Download, ExternalLink, FileText } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';
import { SectionHeader } from './SectionHeader';

const cvHighlights = [
  'Information Technology Graduate — CUSTECH, Osara (CGPA: 4.51/5.00 · 2022–2026)',
  'Technical Analyst at Qantro Software Labs Ltd (2026–Present)',
  'SIWES IT Trainee at CUSTECH ICT Unit — Cisco Packet Tracer & campus network configuration',
  'Cisco Python Essentials 2 (2025) & Cisco Networking Essentials (2024)',
];

export function Resume() {
  const [previewMode, setPreviewMode] = useState<'summary' | 'pdf'>('summary');

  return (
    <section id="resume" className="relative border-t border-line/70 py-24 lg:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeader
          kicker="06 / Curriculum Vitae"
          title="Resume & Qualifications."
          description="Preview or download my full PDF curriculum vitae covering education, technical roles, projects, certifications, and referees."
        />

        <div className="mt-14 grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Info & Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl border border-line bg-surface p-6 sm:p-8 lg:col-span-5"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/35 bg-gold/10 text-gold">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-ink-primary">
                  {siteConfig.fullName}
                </h3>
                <p className="font-mono text-xs text-ink-secondary">
                  {siteConfig.resumeFileName}
                </p>
              </div>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-ink-secondary">
              Seeking IT support, software engineering, backend development, or graduate trainee
              roles where I can contribute practical technical skills and keep growing alongside
              strong engineering teams.
            </p>

            <ul className="mt-6 space-y-3 border-t border-line/80 pt-5">
              {cvHighlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-secondary"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-gold"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row lg:flex-col">
              <a
                href={siteConfig.resume}
                download={siteConfig.resumeFileName}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-5 py-3.5 text-sm font-semibold text-obsidian transition-colors hover:bg-gold-light"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download CV (PDF)</span>
              </a>

              <a
                href={siteConfig.resume}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-navy px-5 py-3.5 text-sm font-medium text-ink-primary transition-colors hover:border-gold/60 hover:text-gold"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>Open Full PDF in New Tab</span>
              </a>
            </div>
          </motion.div>

          {/* Right Document Preview Panel */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card lg:col-span-7"
          >
            {/* Preview Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-navy px-5 py-3.5">
              <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-obsidian p-1">
                <button
                  type="button"
                  onClick={() => setPreviewMode('summary')}
                  className={`rounded-md px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                    previewMode === 'summary'
                      ? 'bg-gold text-obsidian'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  Document View
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('pdf')}
                  className={`rounded-md px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                    previewMode === 'pdf'
                      ? 'bg-gold text-obsidian'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  Native PDF
                </button>
              </div>

              <a
                href={siteConfig.resume}
                download={siteConfig.resumeFileName}
                aria-label="Download Yahaya Muhammad Tohir Curriculum Vitae PDF"
                className="inline-flex items-center gap-1.5 font-mono text-xs text-gold hover:text-gold-light"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download PDF</span>
              </a>
            </div>

            {previewMode === 'summary' ? (
              /* Structured faithful rendering of Yahaya_Muhammad_Tohir_CV.pdf (works on every device/mobile) */
              <div className="max-h-[600px] overflow-y-auto bg-[#0D1320] p-6 sm:p-8">
                <div className="mx-auto max-w-2xl rounded-xl border border-line/90 bg-obsidian p-6 text-xs leading-relaxed text-ink-secondary sm:p-7">
                  {/* CV Header */}
                  <div className="border-b border-gold/40 pb-4 text-center">
                    <h4 className="font-display text-lg font-bold tracking-wide text-ink-primary">
                      YAHAYA MUHAMMAD TOHIR
                    </h4>
                    <p className="mt-1 font-mono text-[11px] text-ink-secondary">
                      {siteConfig.location} · {siteConfig.phone} · {siteConfig.email}
                    </p>
                  </div>

                  {/* Summary */}
                  <div className="mt-4">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                      Professional Summary
                    </p>
                    <p className="mt-1.5 text-ink-secondary">
                      Information Technology Graduate (2026 · CGPA: 4.51/5.00) with practical
                      experience in network setup and configuration, Python programming, database
                      management and system development. Currently a Technical Analyst at Qantro
                      Software Labs Ltd, contributing to the CoolCredit platform.
                    </p>
                  </div>

                  {/* Education */}
                  <div className="mt-4 border-t border-line/70 pt-3.5">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                      Education
                    </p>
                    <div className="mt-2 space-y-2">
                      <div className="flex flex-wrap justify-between gap-1">
                        <span className="font-semibold text-ink-primary">
                          Information Technology Graduate — B.Sc. IT (CGPA: 4.51/5.00)
                        </span>
                        <span className="font-mono text-[10px] text-gold">2022 – 2026</span>
                      </div>
                      <p className="text-[11px]">
                        Confluence University of Science and Technology (CUSTECH), Osara —
                        Final-year project: Blood Donation Information Management System.
                      </p>
                      <div className="flex flex-wrap justify-between gap-1 pt-1">
                        <span className="font-semibold text-ink-primary">
                          Secondary School Education — Mubarak Model Academy, Ege
                        </span>
                        <span className="font-mono text-[10px] text-ink-secondary">
                          2015 – 2021
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Work Experience */}
                  <div className="mt-4 border-t border-line/70 pt-3.5">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                      Work Experience
                    </p>
                    <div className="mt-2 space-y-2.5">
                      <div>
                        <div className="flex flex-wrap justify-between gap-1">
                          <span className="font-semibold text-ink-primary">
                            Technical Analyst, Qantro Software Labs Ltd
                          </span>
                          <span className="font-mono text-[10px] text-gold">2026 – Present</span>
                        </div>
                        <p className="mt-0.5 text-[11px]">
                          Work on CoolCredit (environmental &amp; surface management system),
                          hackathons, and team-based software development.
                        </p>
                      </div>
                      <div>
                        <div className="flex flex-wrap justify-between gap-1">
                          <span className="font-semibold text-ink-primary">
                            SIWES Trainee, ICT Unit, CUSTECH
                          </span>
                          <span className="font-mono text-[10px] text-gold">2025 – 2026</span>
                        </div>
                        <p className="mt-0.5 text-[11px]">
                          Cisco Packet Tracer simulations, campus building network setup &amp;
                          configuration, Python programming, and database management.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Certifications & Referees */}
                  <div className="mt-4 grid gap-3 border-t border-line/70 pt-3.5 sm:grid-cols-2">
                    <div>
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                        Certifications
                      </p>
                      <ul className="mt-1.5 space-y-1 text-[11px]">
                        <li>• Cisco Python Essentials 2 (Feb 2025)</li>
                        <li>• Cisco Networking Essentials (2024)</li>
                      </ul>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                        Referees
                      </p>
                      <p className="mt-1.5 text-[11px]">
                        Mrs. K. B. Ahmed (HOD, CUSTECH) · Mr. Emmanuel Ocheme (Team Leader, Qantro
                        Software Labs Ltd). Available on request.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative h-[540px] w-full bg-obsidian sm:h-[600px]">
                <object
                  data={`${siteConfig.resume}#toolbar=0&navpanes=0&view=FitH`}
                  type="application/pdf"
                  aria-label="Yahaya Muhammad Tohir Curriculum Vitae PDF Preview"
                  className="h-full w-full"
                >
                  <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                    <FileText className="h-10 w-10 text-gold" aria-hidden="true" />
                    <p className="mt-4 font-display text-base font-semibold text-ink-primary">
                      Inline PDF preview is unavailable in this browser.
                    </p>
                    <p className="mt-2 max-w-sm text-sm text-ink-secondary">
                      Switch back to Document View or download the full PDF curriculum vitae below.
                    </p>
                    <a
                      href={siteConfig.resume}
                      download={siteConfig.resumeFileName}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-sm font-semibold text-obsidian hover:bg-gold-light"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Download Yahaya Muhammad Tohir CV (PDF)</span>
                    </a>
                  </div>
                </object>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
