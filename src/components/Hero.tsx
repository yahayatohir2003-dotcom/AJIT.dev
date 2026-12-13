import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, ArrowRight, Download, Mail, Terminal, Network } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';
import { GitHubIcon, LinkedInIcon, WhatsAppIcon, XSocialIcon } from './Icons';

export function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const portraitY = useTransform(scrollYProgress, [0, 1], [0, prefersReducedMotion ? 0 : 42]);
  const floatTopY = useTransform(scrollYProgress, [0, 1], [0, prefersReducedMotion ? 0 : -24]);
  const floatBottomY = useTransform(scrollYProgress, [0, 1], [0, prefersReducedMotion ? 0 : 28]);

  const socialLinks = [
    siteConfig.socials.github
      ? {
          label: 'GitHub',
          href: siteConfig.socials.github,
          icon: <GitHubIcon className="h-4 w-4" />,
        }
      : null,
    siteConfig.socials.linkedin
      ? {
          label: 'LinkedIn',
          href: siteConfig.socials.linkedin,
          icon: <LinkedInIcon className="h-4 w-4" />,
        }
      : null,
    siteConfig.socials.x
      ? {
          label: 'X (Twitter)',
          href: siteConfig.socials.x,
          icon: <XSocialIcon className="h-4 w-4" />,
        }
      : null,
    siteConfig.whatsappUrl
      ? {
          label: 'WhatsApp',
          href: siteConfig.whatsappUrl,
          icon: <WhatsAppIcon className="h-4 w-4" />,
        }
      : null,
    siteConfig.email
      ? {
          label: 'Email',
          href: `mailto:${siteConfig.email}`,
          icon: <Mail className="h-4 w-4" />,
        }
      : null,
  ].filter(Boolean) as { label: string; href: string; icon: React.ReactNode }[];

  return (
    <section
      id="home"
      ref={heroRef}
      className="relative flex min-h-screen items-center overflow-hidden pt-24 pb-16 sm:pt-28 sm:pb-24"
    >
      {/* Subtle architectural grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-60 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_35%,#000_55%,transparent_100%)]"
      />

      {/* Minimal restrained ambient gold & cool edge light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[10%] h-[420px] w-[420px] rounded-full bg-gold/[0.08] blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-12 left-[5%] h-[280px] w-[280px] rounded-full bg-electric/[0.05] blur-[110px]"
      />

      <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* LEFT COLUMN */}
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-2.5 rounded-full border border-line bg-navy/80 px-3.5 py-1.5"
            >
              <span className="h-2 w-2 rounded-full bg-gold" aria-hidden="true" />
              <span className="font-mono text-xs font-medium tracking-[0.18em] text-gold">
                HELLO, I&apos;M MUHAMMAD TOHIR
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 font-display text-4xl font-bold leading-[1.1] tracking-tight text-ink-primary sm:text-5xl lg:text-[3.4rem]"
            >
              Building Digital Experiences.{' '}
              <span className="text-gold">Solving Real-World Problems.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg"
            >
              I&apos;m an IT professional and Full Stack developer passionate about building
              practical technology solutions, developing software systems and exploring
              innovative approaches to solving problems.
            </motion.p>

            {/* Primary & Secondary CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <a
                href="#projects"
                className="group inline-flex items-center gap-2 rounded-xl bg-gold px-6 py-3.5 text-sm font-semibold text-obsidian transition-all duration-200 hover:bg-gold-light"
              >
                <span>Explore My Work</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </a>

              <a
                href={siteConfig.resume}
                download={siteConfig.resumeFileName}
                className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface/80 px-6 py-3.5 text-sm font-medium text-ink-primary transition-all duration-200 hover:border-gold/60 hover:text-gold"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download My CV</span>
              </a>
            </motion.div>

            {/* Social Media Links */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="mt-9 flex flex-wrap items-center gap-3"
            >
              <span className="mr-1 font-mono text-xs uppercase tracking-[0.14em] text-ink-secondary">
                Connect
              </span>
              <span className="h-px w-6 bg-line" aria-hidden="true" />
              <div className="flex items-center gap-2">
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target={social.href.startsWith('http') ? '_blank' : undefined}
                    rel={social.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                    aria-label={social.label}
                    title={social.label}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-navy/70 text-ink-secondary transition-all duration-200 hover:-translate-y-0.5 hover:border-gold/60 hover:text-gold"
                  >
                    {social.icon}
                  </a>
                ))}
              </div>
            </motion.div>
          </div>

          {/* RIGHT COLUMN — Authentic Portrait Frame */}
          <div className="relative mx-auto w-full max-w-[400px] lg:col-span-5 lg:max-w-none">
            <motion.div
              style={{ y: portraitY }}
              initial={{ opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              {/* Subtle champagne gold ambient halo behind frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 rounded-3xl bg-gold/10 blur-2xl"
              />

              {/* Architectural portrait frame */}
              <div className="relative overflow-hidden rounded-2xl border border-gold/30 bg-navy p-2.5 shadow-card">
                {/* Corner hairline ticks */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2.5 top-2.5 z-10 h-4 w-4 border-l-2 border-t-2 border-gold/70"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 top-2.5 z-10 h-4 w-4 border-r-2 border-t-2 border-gold/70"
                />

                <div className="relative aspect-[4/4.5] overflow-hidden rounded-xl bg-surface">
                  <img
                    src={siteConfig.profileImage}
                    alt="Muhammad Tohir — IT Professional and Full Stack Developer"
                    className="h-full w-full object-cover object-top"
                    fetchPriority="high"
                  />
                  {/* Subtle bottom vignette so caption integrates cleanly without altering face */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-obsidian/85 via-obsidian/25 to-transparent"
                  />
                  <div className="absolute inset-x-4 bottom-3.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-display text-sm font-semibold text-ink-primary">
                        {siteConfig.fullName}
                      </p>
                      <p className="font-mono text-[11px] text-gold">
                        {siteConfig.brand} · {siteConfig.location}
                      </p>
                    </div>
                    <span className="rounded-md border border-gold/40 bg-obsidian/75 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-gold backdrop-blur-sm">
                      B.Sc. IT
                    </span>
                  </div>
                </div>
              </div>

              {/* Restrained floating tech element 1 (top-left edge, never covering face) */}
              <motion.div
                style={{ y: floatTopY }}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { y: [0, -6, 0] }
                }
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -left-4 top-8 hidden items-center gap-2.5 rounded-xl border border-line bg-navy/95 px-3.5 py-2.5 shadow-card backdrop-blur-sm sm:flex"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold/15 text-gold">
                  <Terminal className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-ink-secondary">
                    Engineering
                  </p>
                  <p className="text-xs font-semibold text-ink-primary">
                    Full Stack &amp; Backend
                  </p>
                </div>
              </motion.div>

              {/* Restrained floating tech element 2 (bottom-right edge) */}
              <motion.div
                style={{ y: floatBottomY }}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { y: [0, 6, 0] }
                }
                transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
                className="absolute -right-4 bottom-20 hidden items-center gap-2.5 rounded-xl border border-line bg-navy/95 px-3.5 py-2.5 shadow-card backdrop-blur-sm sm:flex"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-electric/15 text-electric">
                  <Network className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-ink-secondary">
                    Infrastructure
                  </p>
                  <p className="text-xs font-semibold text-ink-primary">
                    Networking &amp; IT Support
                  </p>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.6 }}
          className="mt-14 flex justify-center lg:mt-16"
        >
          <a
            href="#about"
            aria-label="Scroll to About section"
            className="group inline-flex flex-col items-center gap-2 text-ink-secondary transition-colors hover:text-gold"
          >
            <span className="font-mono text-[11px] uppercase tracking-[0.2em]">Scroll</span>
            <motion.span
              animate={prefersReducedMotion ? undefined : { y: [0, 5, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </motion.span>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
