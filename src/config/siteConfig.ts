export interface SiteConfig {
  name: string;
  fullName: string;
  brand: string;
  title: string;
  tagline: string;
  email: string;
  phone: string;
  whatsapp: string;
  whatsappUrl: string;
  location: string;
  logo: string;
  brandIcon: string;
  profileImage: string;
  socials: {
    github: string;
    linkedin: string;
    x: string;
    instagram: string;
    facebook: string;
    website: string;
  };
  resume: string;
  resumeFileName: string;
  contactForm: {
    provider: 'web3forms';
    endpoint: string;
    accessKey: string;
  };
}

/**
 * Central editable portfolio configuration for AJIT.dev.
 * Update personal details, social links, resume path, or contact form settings here.
 * Leave optional social URLs empty ("") to automatically hide them from the UI.
 * Keep your Web3Forms access key in environment variables (.env.local / Vercel)
 * rather than committing keys into public source code.
 */
export const siteConfig: SiteConfig = {
  name: 'Muhammad Tohir',
  fullName: 'Yahaya Muhammad Tohir',
  brand: 'AJIT.dev',
  title: 'IT Professional | Full Stack Developer',
  tagline: 'Building practical software systems, reliable backends, and resilient IT infrastructure.',

  email: 'yahayatohir2003@gmail.com',
  phone: '08141583559',
  whatsapp: '08141583559',
  whatsappUrl: 'https://wa.me/2348141583559',

  location: 'Kogi State, Nigeria',

  logo: '/assets/branding/logo.png',
  brandIcon: '/favicon.svg',
  profileImage: '/assets/profile/profile.png',

  socials: {
    github: 'https://github.com/yahayatohir2003-dotcom',
    linkedin: 'https://www.linkedin.com/in/muhammad-tohir-yahaya-5a2300412/',
    x: 'https://x.com/Abu_Juwairiyyah',
    instagram: '',
    facebook: '',
    website: '',
  },

  resume: '/assets/resume/Yahaya_Muhammad_Tohir_CV.pdf',
  resumeFileName: 'Yahaya_Muhammad_Tohir_CV.pdf',

  contactForm: {
    provider: 'web3forms',
    endpoint: 'https://api.web3forms.com/submit',
    accessKey: import.meta.env.VITE_WEB3FORMS_ACCESS_KEY || '',
  },
};

export const isConfiguredValue = (value: string | undefined): boolean => {
  if (!value) return false;
  const trimmed = value.trim();
  if (trimmed.length === 0) return false;
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) return false;
  if (trimmed.toUpperCase() === 'YOUR_ACCESS_KEY') return false;
  return true;
};
