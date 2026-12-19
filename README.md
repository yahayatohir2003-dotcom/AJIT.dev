# AJIT.dev — Personal Developer Portfolio, Insights CMS & Reader Membership

Personal portfolio, technical blog (**Insights**), private administrator CMS, universal article sharing, and reader newsletter system for **Yahaya Muhammad Tohir (AJIT.dev)** — Information Technology Graduate (`CGPA: 4.51/5.00`) & Full Stack Developer.

## Tech Stack

- **Frontend:** React 19 + TypeScript + Vite + React Router + Tailwind CSS + Framer Motion + Lucide React
- **Backend / Auth / Storage:** Supabase (Auth, PostgreSQL with Row Level Security, Storage, Edge Functions)
- **Contact Form:** Web3Forms (`https://api.web3forms.com/submit`)
- **Newsletter Email Delivery:** Resend via Supabase Edge Function (`supabase/functions/notify-new-article`)

## Application Routes

- `/` — Main portfolio (Hero, About, Skills, Projects, Experience, Certifications, Insights + Newsletter, Resume, Contact)
- `/insights` — Public blog listing with search, category filters, and newsletter banner
- `/insights/:slug` — Individual article page with universal Web Share API + social sharing modal, tags, newsletter banner, and related articles
- `/reader/register` — Public reader account registration (email verification + explicit newsletter consent)
- `/reader/login` — Reader sign-in
- `/reader/forgot-password` & `/reader/reset-password` — Secure password recovery flow
- `/reader/account` — Protected reader dashboard (profile name, subscribe/unsubscribe toggle, password reset)
- `/unsubscribe?token=<uuid>` — One-click token unsubscribe landing page
- `/admin/login` & `/admin` — Private administrator dashboard (strictly restricted to `public.admin_users`)

## Supabase Database & Auth Setup

1. Run [supabase/schema.sql](supabase/schema.sql) in **Supabase → SQL Editor** (creates `admin_users`, `articles`, `blog-images` bucket, and admin RLS).
2. Run [supabase/migrations/20261214_reader_newsletter.sql](supabase/migrations/20261214_reader_newsletter.sql) in **Supabase → SQL Editor** (adds `reader_profiles`, `newsletter_subscriptions`, auth sync triggers, `unsubscribe_by_token`, `article_notification_runs`, `article_notification_deliveries`, and `get_admin_newsletter_overview`).
3. In **Authentication → Providers → Email**:
   - Enable Email provider
   - **Allow new users to sign up:** `ON` (for public reader membership; admin access remains locked down exclusively via `public.admin_users`)
   - **Confirm email:** `ON` (required so only verified subscribers receive newsletter emails)
4. In **Authentication → URL Configuration**:
   - Set **Site URL** to your production domain (e.g. `https://your-site.vercel.app`)
   - Add **Redirect URLs**:
     - `http://localhost:5173/reader/account`
     - `http://localhost:5173/reader/reset-password`
     - `https://your-site.vercel.app/reader/account`
     - `https://your-site.vercel.app/reader/reset-password`

## Resend Edge Function Setup (Automatic New Article Emails)

Never place `RESEND_API_KEY`, `GEMINI_API_KEY`, or `SUPABASE_SERVICE_ROLE_KEY` in frontend code or `VITE_*` variables. Configure them exclusively as **server-side Supabase Edge Function secrets**:

```bash
supabase secrets set RESEND_API_KEY=re_xxxxxxxxx
supabase secrets set NEWSLETTER_FROM_EMAIL="AJIT.dev Insights <insights@yourdomain.com>"
supabase secrets set SITE_URL="https://your-site.vercel.app"
supabase functions deploy notify-new-article
```

## AI Writing & Technology News Research Assistant Setup

Inside `/admin` → **AI Writing Assistant**, authenticated administrators can draft articles, build tutorials, research live public RSS/Atom tech news feeds, and apply 13 AI editing tools (including highlighted-selection editing).

1. Run [supabase/migrations/20261217_ai_assistant_usage.sql](supabase/migrations/20261217_ai_assistant_usage.sql) in **Supabase → SQL Editor** (enables per-admin sliding-window rate limits protecting your Gemini free tier).
2. Set your Google AI Studio free-tier key as a Supabase secret and deploy both Edge Functions:
   ```bash
   supabase secrets set GEMINI_API_KEY=your_google_ai_studio_api_key
   supabase functions deploy ajit-tech-news
   supabase functions deploy ajit-ai-writer
   ```
   Optional overrides (defaults stay free-tier friendly):
   - `GEMINI_MODEL` (default: `gemini-3.5-flash-lite`)
   - `AI_MAX_PER_MINUTE` (default: `8`)
   - `AI_MAX_PER_DAY` (default: `40`)

## Environment Variables (Frontend — `.env.local` & Vercel)

```env
VITE_WEB3FORMS_ACCESS_KEY=YOUR_ACCESS_KEY
VITE_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

## Local Development & Build

```bash
npm install
npm run dev
npm run build
npm run preview
```
