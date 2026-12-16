import { motion } from 'framer-motion';
import { Briefcase, GraduationCap, MapPin, ShieldCheck } from 'lucide-react';
import { SectionHeader } from './SectionHeader';

const verifiedCards = [
  {
    icon: GraduationCap,
    label: 'Education',
    value: 'Information Technology Graduate',
    detail:
      'Confluence University of Science and Technology (CUSTECH), Osara · CGPA: 4.51/5.00 · 2022–2026',
    accent: 'gold' as const,
  },
  {
    icon: Briefcase,
    label: 'Current Role',
    value: 'Technical Analyst',
    detail: 'Qantro Software Labs Ltd · Contributing to the CoolCredit software platform',
    accent: 'electric' as const,
  },
  {
    icon: ShieldCheck,
    label: 'Core Focus',
    value: 'Systems & Networks',
    detail: 'Backend architecture, relational databases, network setup & technical troubleshooting',
    accent: 'gold' as const,
  },
  {
    icon: MapPin,
    label: 'Location & Languages',
    value: 'Kogi State, Nigeria',
    detail: 'Available for IT support, software engineering & graduate opportunities · English, Ebira',
    accent: 'electric' as const,
  },
];

export function About() {
  return (
    <section id="about" className="relative border-t border-line/70 bg-navy/40 py-24 lg:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeader
          kicker="01 / About Me"
          title="Bridging Practical IT Infrastructure with Reliable Software Systems."
        />

        <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Narrative Column */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5 text-base leading-relaxed text-ink-secondary lg:col-span-7"
          >
            <p className="text-lg text-ink-primary/95">
              I am <span className="font-semibold text-gold">Yahaya Muhammad Tohir</span>, an
              Information Technology Graduate (<span className="text-ink-primary">CGPA: 4.51/5.00</span>) from{' '}
              <span className="text-ink-primary">
                Confluence University of Science and Technology (CUSTECH), Osara
              </span>
              , within the Faculty of Computing and Informatics.
            </p>

            <p>
              My technical foundation spans both software engineering and real-world IT
              infrastructure. During my industrial training at the CUSTECH ICT Unit, I designed and
              simulated network topologies in Cisco Packet Tracer, configured physical campus
              networks, and strengthened my hands-on work with Python programming and database
              management. Today, as a Technical Analyst at{' '}
              <span className="text-ink-primary">Qantro Software Labs Ltd</span>, I collaborate on
              production software systems such as CoolCredit and participate in fast-paced
              hackathons.
            </p>

            <p>
              When approaching technical problems, I prioritize clarity, verifiability, and
              maintainable architecture—whether that means structuring a normalized MySQL database,
              building a role-based web application, or diagnosing a stubborn network issue. I am
              focused on growing into an impact-driven software engineer and IT specialist who
              builds dependable tools that solve everyday institutional and business challenges.
            </p>

            {/* Approach Pillars */}
            <div className="grid gap-3 pt-3 sm:grid-cols-3">
              {[
                { title: 'Structured Logic', desc: 'Clean backend design & clear data modeling' },
                { title: 'Hands-On IT', desc: 'Network setup, diagnostics & reliable support' },
                { title: 'Collaborative', desc: 'Team development, leadership & documentation' },
              ].map((pillar) => (
                <div
                  key={pillar.title}
                  className="rounded-xl border border-line bg-surface/70 p-4"
                >
                  <p className="font-mono text-xs font-medium text-gold">{pillar.title}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                    {pillar.desc}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Verified Information Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            {verifiedCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.05 }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.07,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="group flex items-start gap-4 rounded-xl border border-line bg-surface p-5 transition-colors duration-200 hover:border-gold/45"
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
                      card.accent === 'gold'
                        ? 'border-gold/30 bg-gold/10 text-gold'
                        : 'border-electric/30 bg-electric/10 text-electric'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-secondary">
                      {card.label}
                    </p>
                    <p className="mt-0.5 font-display text-base font-semibold text-ink-primary">
                      {card.value}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                      {card.detail}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
