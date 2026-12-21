import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { siteConfig } from '../config/siteConfig';

export interface NavItem {
  id: string;
  label: string;
  route?: string;
}

const navItems: NavItem[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'insights', label: 'Insights', route: '/insights' },
  { id: 'contact', label: 'Contact' },
];

export function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const isHomePage = location.pathname === '/';
  const isInsightsRoute = location.pathname.startsWith('/insights');

  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>(
    isInsightsRoute ? 'insights' : 'home'
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (isInsightsRoute) {
      setActiveSection('insights');
    }
  }, [isInsightsRoute]);

  useEffect(() => {
    const trackedSections: { id: string; navId: string }[] = [
      { id: 'home', navId: 'home' },
      { id: 'about', navId: 'about' },
      { id: 'skills', navId: 'skills' },
      { id: 'projects', navId: 'projects' },
      { id: 'experience', navId: 'experience' },
      { id: 'certifications', navId: 'experience' },
      { id: 'insights', navId: 'insights' },
      { id: 'resume', navId: 'experience' },
      { id: 'contact', navId: 'contact' },
    ];

    let rafId = 0;

    const updateActiveSection = () => {
      const scrollY = window.scrollY;
      setScrolled(scrollY > 24);

      if (!isHomePage) {
        if (isInsightsRoute) setActiveSection('insights');
        return;
      }

      const docHeight = document.documentElement.scrollHeight;
      if (window.innerHeight + scrollY >= docHeight - 60) {
        setActiveSection('contact');
        return;
      }

      const threshold = window.innerHeight * 0.34;
      let current = 'home';

      for (const item of trackedSections) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= threshold) {
          current = item.navId;
        }
      }

      setActiveSection(current);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateActiveSection);
    };

    updateActiveSection();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [isHomePage, isInsightsRoute]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const handleNavClick = (item: NavItem) => {
    setMobileOpen(false);
    setActiveSection(item.id);

    if (item.id === 'insights') {
      if (isHomePage) {
        const el = document.getElementById('insights');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      navigate('/insights');
      return;
    }

    if (isHomePage) {
      const el = document.getElementById(item.id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      navigate(item.id === 'home' ? '/' : `/#${item.id}`);
    }
  };

  const handleSectionAnchor = (sectionId: string) => {
    setMobileOpen(false);
    setActiveSection(sectionId);
    if (isHomePage) {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate(sectionId === 'home' ? '/' : `/#${sectionId}`);
    }
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-line/80 bg-obsidian/85 backdrop-blur-md'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5 sm:px-8"
      >
        {/* Brand Logo */}
        <a
          href="/#home"
          onClick={(e) => {
            e.preventDefault();
            handleSectionAnchor('home');
          }}
          className="group flex items-center gap-3 focus-visible:rounded-md"
          aria-label={`${siteConfig.brand} — Home`}
        >
          <img
            src={siteConfig.logo}
            alt={siteConfig.brand}
            width={1985}
            height={665}
            decoding="async"
            fetchPriority="high"
            draggable={false}
            className="h-8 w-auto shrink-0 select-none object-contain transition-opacity duration-200 group-hover:opacity-90 sm:h-9"
          />
        </a>

        {/* Desktop Links */}
        <ul className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            const href = item.route ?? `/#${item.id}`;
            return (
              <li key={item.id}>
                <a
                  href={href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item);
                  }}
                  className={`relative px-3.5 py-2 text-sm font-medium transition-colors duration-200 ${
                    isActive
                      ? 'text-ink-primary'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="activeNavIndicator"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-x-3 -bottom-0.5 h-[2px] rounded-full bg-gold"
                    />
                  )}
                </a>
              </li>
            );
          })}
        </ul>

        {/* Desktop CTA + Mobile Hamburger */}
        <div className="flex items-center gap-3">
          <a
            href="/#contact"
            onClick={(e) => {
              e.preventDefault();
              handleSectionAnchor('contact');
            }}
            className="hidden items-center gap-1.5 rounded-lg border border-gold/60 bg-gold/10 px-4 py-2 text-sm font-medium text-gold transition-all duration-200 hover:border-gold hover:bg-gold hover:text-obsidian lg:inline-flex"
          >
            <span>Let&apos;s Talk</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface/80 text-ink-primary transition-colors hover:border-gold/60 hover:text-gold lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 top-20 z-40 bg-obsidian/80 backdrop-blur-sm lg:hidden"
              aria-hidden="true"
            />
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-x-4 top-24 z-50 rounded-2xl border border-line bg-navy p-5 shadow-2xl lg:hidden"
            >
              <ul className="flex flex-col gap-1">
                {navItems.map((item, idx) => {
                  const isActive = activeSection === item.id;
                  const href = item.route ?? `/#${item.id}`;
                  return (
                    <motion.li
                      key={item.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.04 }}
                    >
                      <a
                        href={href}
                        onClick={(e) => {
                          e.preventDefault();
                          handleNavClick(item);
                        }}
                        className={`flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium transition-colors ${
                          isActive
                            ? 'bg-gold/10 text-gold'
                            : 'text-ink-secondary hover:bg-surface hover:text-ink-primary'
                        }`}
                      >
                        <span>{item.label}</span>
                        {isActive && (
                          <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                        )}
                      </a>
                    </motion.li>
                  );
                })}
              </ul>

              <div className="mt-4 border-t border-line pt-4">
                <a
                  href="/#contact"
                  onClick={(e) => {
                    e.preventDefault();
                    handleSectionAnchor('contact');
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 py-3 text-sm font-semibold text-obsidian transition-colors hover:bg-gold-light"
                >
                  <span>Let&apos;s Talk</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
