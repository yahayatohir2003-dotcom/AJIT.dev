# AJIT.dev — Personal Developer Portfolio

Personal portfolio website for **Yahaya Muhammad Tohir (AJIT.dev)** — IT Professional & Full Stack Developer.

## Tech Stack

- **Framework:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS (Obsidian `#080B12`, Navy `#101827`, Surface `#151D2B`, Champagne Gold `#C49A54`, Electric Blue `#579BFF`)
- **Typography:** Sora, Inter, JetBrains Mono
- **Motion:** Framer Motion (with `prefers-reduced-motion` support)
- **Icons:** Lucide React + custom brand icons

## Editing Your Content

- **Personal details, contact info, social links, resume path & form settings:** [src/config/siteConfig.ts](src/config/siteConfig.ts)
- **Projects (descriptions, technologies, GitHub URLs & live demo URLs):** [src/config/projects.ts](src/config/projects.ts)
- **Skills, Experience/Education timeline, Certifications & Achievements:** [src/config/portfolioData.ts](src/config/portfolioData.ts)

Leave optional social URLs or project GitHub/Demo links empty (`""`) to hide them cleanly until ready.

## Connecting the Contact Form (Web3Forms)

The contact form submits directly to the official [Web3Forms](https://web3forms.com/) API (`https://api.web3forms.com/submit`) and will never show a fake success message when unconfigured.

1. Get your Web3Forms access key from [https://web3forms.com/](https://web3forms.com/).
2. For local development, copy `.env.example` to `.env.local` and set:
   ```env
   VITE_WEB3FORMS_ACCESS_KEY=your_actual_access_key
   ```
   *(Never commit `.env.local` or your actual access key to GitHub — `.env.local` is already ignored in `.gitignore`.)*
3. For Vercel deployment, add `VITE_WEB3FORMS_ACCESS_KEY` in **Vercel → Project Settings → Environment Variables** (select Production, Preview, and Development as needed), then redeploy.

## Local Development & Build

```bash
npm install
npm run dev       # Start local dev server
npm run build     # TypeScript check + production build
npm run preview   # Preview built dist/ locally
```

## Deploying to Vercel

This repository includes `vercel.json` pre-configured for Vite SPA routing and immutable asset caching:

1. Push the project to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Framework preset is automatically detected as **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Add `VITE_WEB3FORMS_ACCESS_KEY` in **Project Settings → Environment Variables**, then click **Deploy** (or trigger a redeploy after saving the variable so Vite embeds it at build time).
