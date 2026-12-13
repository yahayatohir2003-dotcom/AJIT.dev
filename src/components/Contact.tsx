import { useRef, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Mail,
  MapPin,
  Send,
} from 'lucide-react';
import { siteConfig } from '../config/siteConfig';
import { submitToWeb3Forms } from '../utils/web3forms';
import { GitHubIcon, LinkedInIcon, WhatsAppIcon, XSocialIcon } from './Icons';
import { SectionHeader } from './SectionHeader';

interface FormState {
  fullName: string;
  email: string;
  subject: string;
  message: string;
}

interface FieldErrors {
  fullName?: string;
  email?: string;
  subject?: string;
  message?: string;
}

type SubmitStatus =
  | { type: 'idle' }
  | { type: 'submitting' }
  | { type: 'success'; message: string }
  | { type: 'error'; message: string; showMailtoFallback?: boolean };

const initialFormState: FormState = {
  fullName: '',
  email: '',
  subject: '',
  message: '',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Contact() {
  const [form, setForm] = useState<FormState>(initialFormState);
  const [botcheck, setBotcheck] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<SubmitStatus>({ type: 'idle' });
  const [copiedEmail, setCopiedEmail] = useState(false);
  const isSubmittingRef = useRef(false);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (form.fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!EMAIL_REGEX.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (form.subject.trim().length < 3) {
      next.subject = 'Please provide a brief subject for your message.';
    }
    if (form.message.trim().length < 10) {
      next.message = 'Please enter a message of at least 10 characters.';
    }
    return next;
  };

  const buildMailtoHref = () => {
    const subject = encodeURIComponent(form.subject.trim() || 'Portfolio Inquiry — AJIT.dev');
    const body = encodeURIComponent(
      `Name: ${form.fullName.trim()}\nEmail: ${form.email.trim()}\n\n${form.message.trim()}`
    );
    return `mailto:${siteConfig.email}?subject=${subject}&body=${body}`;
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(siteConfig.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setCopiedEmail(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (isSubmittingRef.current || status.type === 'submitting') {
      return;
    }

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    isSubmittingRef.current = true;
    setStatus({ type: 'submitting' });

    try {
      const result = await submitToWeb3Forms(
        {
          name: form.fullName,
          email: form.email,
          subject: form.subject,
          message: form.message,
          botcheck,
        },
        {
          endpoint: siteConfig.contactForm.endpoint,
          accessKey: siteConfig.contactForm.accessKey,
          fromName: `${siteConfig.brand} Portfolio`,
        }
      );

      if (!result.ok) {
        setStatus({
          type: 'error',
          message: result.message,
          showMailtoFallback: true,
        });
        return;
      }

      setForm(initialFormState);
      setBotcheck(false);
      setErrors({});
      setStatus({
        type: 'success',
        message: result.message,
      });
    } finally {
      isSubmittingRef.current = false;
    }
  };

  const socialProfiles = [
    siteConfig.socials.github
      ? {
          label: 'GitHub',
          handle: 'yahayatohir2003-dotcom',
          href: siteConfig.socials.github,
          icon: <GitHubIcon className="h-4 w-4" />,
        }
      : null,
    siteConfig.socials.linkedin
      ? {
          label: 'LinkedIn',
          handle: 'Muhammad Tohir Yahaya',
          href: siteConfig.socials.linkedin,
          icon: <LinkedInIcon className="h-4 w-4" />,
        }
      : null,
    siteConfig.socials.x
      ? {
          label: 'X (Twitter)',
          handle: '@Abu_Juwairiyyah',
          href: siteConfig.socials.x,
          icon: <XSocialIcon className="h-4 w-4" />,
        }
      : null,
  ].filter(Boolean) as {
    label: string;
    handle: string;
    href: string;
    icon: React.ReactNode;
  }[];

  return (
    <section
      id="contact"
      className="relative border-t border-line/70 bg-navy/40 py-24 lg:py-32"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeader
          kicker="07 / Contact"
          title="Let's Build Something Meaningful."
          description="Have a project, collaboration or opportunity in mind? I'd love to hear from you."
        />

        <div className="mt-14 grid gap-8 lg:grid-cols-12">
          {/* Direct Channels Column */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-4 lg:col-span-5"
          >
            {/* Email Card */}
            <div className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gold/35 bg-gold/10 text-gold">
                    <Mail className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-secondary">
                      Email
                    </p>
                    <a
                      href={`mailto:${siteConfig.email}`}
                      className="mt-1 block break-all text-sm font-medium text-ink-primary transition-colors hover:text-gold"
                    >
                      {siteConfig.email}
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="Copy email address"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-navy text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold"
                >
                  {copiedEmail ? (
                    <Check className="h-3.5 w-3.5 text-gold" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* WhatsApp Card */}
            {siteConfig.whatsapp && (
              <a
                href={siteConfig.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start gap-3.5 rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-gold/50"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-electric/35 bg-electric/10 text-electric">
                  <WhatsAppIcon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-secondary">
                    WhatsApp
                  </p>
                  <p className="mt-1 text-sm font-medium text-ink-primary transition-colors group-hover:text-gold">
                    {siteConfig.whatsapp}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Direct message on WhatsApp
                  </p>
                </div>
              </a>
            )}

            {/* Location Card */}
            <div className="flex items-start gap-3.5 rounded-2xl border border-line bg-surface p-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gold/35 bg-gold/10 text-gold">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-secondary">
                  Location
                </p>
                <p className="mt-1 text-sm font-medium text-ink-primary">
                  {siteConfig.location}
                </p>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Open to on-site, hybrid, and remote collaborations
                </p>
              </div>
            </div>

            {/* Social Profiles */}
            {socialProfiles.length > 0 && (
              <div className="rounded-2xl border border-line bg-surface p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-secondary">
                  Professional Profiles
                </p>
                <div className="mt-3.5 space-y-2.5">
                  {socialProfiles.map((profile) => (
                    <a
                      key={profile.label}
                      href={profile.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between rounded-xl border border-line/80 bg-navy/70 px-4 py-3 transition-colors hover:border-gold/50"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-ink-secondary transition-colors group-hover:text-gold">
                          {profile.icon}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-ink-primary">
                            {profile.label}
                          </p>
                          <p className="font-mono text-[11px] text-ink-secondary">
                            {profile.handle}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-ink-secondary transition-colors group-hover:text-gold">
                        ↗
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </motion.div>

          {/* Contact Form Column */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl border border-line bg-surface p-6 sm:p-8 lg:col-span-7"
          >
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {/* Hidden honeypot field for basic spam protection */}
              <input
                type="checkbox"
                name="botcheck"
                checked={botcheck}
                onChange={(e) => setBotcheck(e.target.checked)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
                style={{ display: 'none' }}
              />

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-fullName"
                    className="mb-2 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                  >
                    Full Name
                  </label>
                  <input
                    id="contact-fullName"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    value={form.fullName}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, fullName: e.target.value }));
                      if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                    }}
                    placeholder="Your full name"
                    aria-invalid={Boolean(errors.fullName)}
                    className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 transition-colors focus:border-gold focus:outline-none"
                  />
                  {errors.fullName && (
                    <p className="mt-1.5 text-xs text-red-400">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="mb-2 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, email: e.target.value }));
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    placeholder="you@example.com"
                    aria-invalid={Boolean(errors.email)}
                    className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 transition-colors focus:border-gold focus:outline-none"
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-red-400">{errors.email}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="mb-2 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                >
                  Subject
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  value={form.subject}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, subject: e.target.value }));
                    if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
                  }}
                  placeholder="Project inquiry, collaboration, or role opportunity"
                  aria-invalid={Boolean(errors.subject)}
                  className="w-full rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 transition-colors focus:border-gold focus:outline-none"
                />
                {errors.subject && (
                  <p className="mt-1.5 text-xs text-red-400">{errors.subject}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="mb-2 block font-mono text-xs uppercase tracking-[0.12em] text-ink-secondary"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  value={form.message}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, message: e.target.value }));
                    if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                  }}
                  placeholder="Share details about your project, timeline, or opportunity..."
                  aria-invalid={Boolean(errors.message)}
                  className="w-full resize-y rounded-xl border border-line bg-navy/90 px-4 py-3 text-sm text-ink-primary placeholder:text-ink-secondary/60 transition-colors focus:border-gold focus:outline-none"
                />
                {errors.message && (
                  <p className="mt-1.5 text-xs text-red-400">{errors.message}</p>
                )}
              </div>

              {/* Status Feedback Banner */}
              {status.type === 'success' && (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <p>{status.message}</p>
                </div>
              )}

              {status.type === 'error' && (
                <div
                  role="alert"
                  className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-100"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                    <p>{status.message}</p>
                  </div>
                  {status.showMailtoFallback && (
                    <div className="mt-3 pl-8">
                      <a
                        href={buildMailtoHref()}
                        className="inline-flex items-center gap-2 rounded-lg border border-gold/60 bg-gold/15 px-3.5 py-2 text-xs font-semibold text-gold transition-colors hover:bg-gold hover:text-obsidian"
                      >
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Send via Email App ({siteConfig.email})</span>
                      </a>
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={status.type === 'submitting'}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-6 py-3.5 text-sm font-semibold text-obsidian transition-all duration-200 hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {status.type === 'submitting' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Sending Message...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Send Message</span>
                  </>
                )}
              </button>
            </form>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
