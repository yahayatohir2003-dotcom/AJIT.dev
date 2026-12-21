import { ArrowUp, Mail } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { siteConfig } from '../config/siteConfig';
import { GitHubIcon, LinkedInIcon, WhatsAppIcon, XSocialIcon } from './Icons';

const footerLinks = [
  { label: 'Home', sectionId: 'home' },
  { label: 'About', sectionId: 'about' },
  { label: 'Skills', sectionId: 'skills' },
  { label: 'Projects', sectionId: 'projects' },
  { label: 'Experience', sectionId: 'experience' },
  { label: 'Insights', route: '/insights' },
  { label: 'Reader Account', route: '/reader/account' },
  { label: 'Resume', sectionId: 'resume' },
  { label: 'Contact', sectionId: 'contact' },
];

export function Footer() {
  const year = new Date().getFullYear();
  const location = useLocation();
  const navigate = useNavigate();
  const isHomePage = location.pathname === '/';

  const socialItems = [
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
          label: 'X',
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
  ].filter(Boolean) as { label: string; href: string; icon: React.ReactNode }[];

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSectionClick = (sectionId: string) => {
    if (isHomePage) {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate(sectionId === 'home' ? '/' : `/#${sectionId}`);
    }
  };

  return (
    <footer className="border-t border-line bg-obsidian py-14">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-10 md:grid-cols-12 md:items-start">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <a
              href="/#home"
              onClick={(e) => {
                e.preventDefault();
                handleSectionClick('home');
              }}
              aria-label={`${siteConfig.brand} — Back to top`}
              className="inline-flex items-center focus-visible:rounded-md"
            >
              <img
                src={siteConfig.logo}
                alt={siteConfig.brand}
                width={1985}
                height={665}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="h-8 w-auto shrink-0 select-none object-contain transition-opacity duration-200 hover:opacity-90"
              />
            </a>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-secondary">
              {siteConfig.tagline}
            </p>
            <a
              href={`mailto:${siteConfig.email}`}
              className="mt-4 inline-flex items-center gap-2 font-mono text-xs text-gold transition-colors hover:text-gold-light"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{siteConfig.email}</span>
            </a>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-4">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-ink-primary">
              Navigation
            </p>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-ink-secondary">
              {footerLinks.map((link) => (
                <li key={link.label}>
                  {link.route ? (
                    <Link
                      to={link.route}
                      className="transition-colors hover:text-gold"
                    >
                      {link.label}
                    </Link>
                  ) : (
                    <a
                      href={`/#${link.sectionId}`}
                      onClick={(e) => {
                        e.preventDefault();
                        if (link.sectionId) handleSectionClick(link.sectionId);
                      }}
                      className="transition-colors hover:text-gold"
                    >
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Socials & Back to Top */}
          <div className="flex flex-col items-start justify-between gap-6 md:col-span-3 md:items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-ink-primary md:text-right">
                Connect
              </p>
              <div className="mt-4 flex items-center gap-2">
                {socialItems.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold"
                  >
                    {item.icon}
                  </a>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3.5 py-2 font-mono text-xs text-ink-secondary transition-colors hover:border-gold/60 hover:text-gold"
            >
              <span>Back to top</span>
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-line/70 pt-6 text-xs text-ink-secondary sm:flex-row">
          <p>
            &copy; {year} <span className="text-ink-primary">{siteConfig.brand}</span> —{' '}
            {siteConfig.fullName}. All rights reserved.
          </p>
          <p className="font-mono text-[11px] text-ink-secondary/80">
            Designed &amp; engineered for clarity and speed.
          </p>
        </div>
      </div>
    </footer>
  );
}
