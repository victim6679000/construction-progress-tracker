# Construction Progress Tracker

A production-ready Progressive Web App for architectural consultation firms in the UAE to track construction project progress — weighted stages, sub-stage sliders, site photos with notes, and client-ready PDF reports.

**Stack:** Next.js 14 (App Router) · React 18 · TypeScript · Tailwind CSS · Supabase (Auth, Postgres, Storage) · @react-pdf/renderer · next-pwa

---

## 1. What's included

- **Authentication** — email/password sign-up & sign-in via Supabase Auth, session-aware middleware that protects all routes except `/login`.
- **Dashboard** — searchable, filterable, sortable grid of project cards with live progress bars and status badges.
- **Project creation** — client/location/emirate/dates, plus an optional stage-weight template.
- **Stage weight editor** — add/rename/remove stages, live running total, blocks saving unless weights sum to 100% (with a one-tap auto-balance).
- **Sub-stage sliders** — large, touch-friendly 0–100% sliders per task, debounced writes to avoid hammering the DB while dragging.
- **Automatic weighted progress** — a stage's progress is the average of its sub-stages; a project's overall progress is the weight-normalized sum of its stages. Recalculated both client-side (instant UI) and server-side (Postgres triggers, so it's correct even if written to directly).
- **Photo uploads with notes** — camera/gallery capture, uploaded to Supabase Storage, tagged to a stage, with an editable note.
- **PDF report generation** — a branded, multi-page report (cover/summary, stage breakdown, photo log) generated server-side with `@react-pdf/renderer` and streamed as a download.
- **PWA** — installable on iPhone and Android, offline fallback page, app icons, manifest, service worker via `next-pwa`.
- **Clean architecture** — typed domain model (`types/`), pure calculation functions (`lib/calculations.ts`), separated Supabase client helpers for browser vs. server, and small single-responsibility components — built to be extended.

---

## 2. Prerequisites

- Node.js 18.17+
- A free [Supabase](https://supabase.com) project
- (Optional) A Vercel account for one-click deployment

---

## 3. Set up Supabase

1. Create a new Supabase project.
2. Open **SQL Editor** and run the entire contents of `supabase/schema.sql`. This creates:
   - `profiles`, `projects`, `stages`, `sub_stages`, `site_photos` tables
   - Row Level Security policies (any authenticated user can read/write; only admins can delete projects)
   - Triggers that automatically recompute `stages.progress` and `projects.overall_progress` whenever a sub-stage or stage weight changes
   - The `site-photos` Storage bucket (public read, authenticated write)
3. In **Project Settings → API**, copy your **Project URL** and **anon public key**.
4. In **Authentication → Providers**, make sure **Email** is enabled. For faster local testing you can disable "Confirm email" under **Authentication → Settings**.

---

## 4. Configure the app

```bash
cp .env.example .env.local
```

Fill in:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
NEXT_PUBLIC_COMPANY_NAME="Your Architectural Consultancy"
NEXT_PUBLIC_COMPANY_LOCATION="Dubai, United Arab Emirates"
```

`SUPABASE_SERVICE_ROLE_KEY` is included in `.env.example` for future server-side scripts (e.g. bulk seeding) — the app itself doesn't require it, since all data access goes through RLS-protected, user-scoped calls.

---

## 5. Run locally

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`, create an account, and you'll land on the dashboard.

---

## 6. Build & deploy

```bash
npm run build
npm start
```

**Recommended host:** Vercel (zero-config Next.js support). Add the same environment variables from `.env.local` to your Vercel project, then deploy. The service worker and manifest are generated automatically at build time by `next-pwa`.

**Installing as an app:**
- **iPhone (Safari):** Share → Add to Home Screen
- **Android (Chrome):** menu → Install app / Add to Home Screen

---

## 7. Project structure

```
app/
  login/                  Auth screen (sign in / sign up)
  dashboard/              Server component fetches projects; client component handles search/filter/sort
  projects/new/           Project creation form + stage weight editor
  projects/[id]/          Project workspace: stages, sub-stages, photos, PDF export
  api/reports/pdf/        Route handler that renders the PDF report server-side
  offline/                PWA offline fallback page
components/               Reusable UI: Button, Card, ProgressBar, ProjectCard, StageWeightEditor,
                           SubStageSlider, PhotoUpload, SearchFilterBar, StatusBadge, AppHeader
lib/
  supabase-browser.ts     Supabase client for Client Components
  supabase-server.ts      Supabase client for Server Components / Route Handlers (cookie-based session)
  calculations.ts         Pure functions for stage/project weighted progress — mirrors the SQL triggers
  constants.ts             App name, default stage template, storage bucket name
  pdf/                     react-pdf document template + helpers
types/                    Shared TypeScript interfaces (Project, Stage, SubStage, SitePhoto)
supabase/schema.sql        Full DB schema, RLS policies, triggers, storage bucket setup
middleware.ts              Session refresh + route protection
```

### How weighted progress works

1. Each **stage** has a `weight` (0–100) and a computed `progress` (0–100), which is the **average** of its sub-stages' progress.
2. **Overall project progress** = `Σ(stage.weight × stage.progress) / Σ(stage.weight) / 100`, i.e. a weight-normalized average. This keeps the number meaningful even mid-setup, before weights are balanced to exactly 100.
3. The UI blocks *saving* stage weights unless they total exactly 100%, but calculation stays robust regardless — see `lib/calculations.ts` and the matching Postgres functions in `supabase/schema.sql` (`recalc_stage_progress`, `recalc_project_progress`).
4. Postgres triggers keep the database authoritative (so progress is correct even from direct SQL edits or a future mobile client); the client also recomputes optimistically for instant feedback while dragging a slider.

### Extending it

- **Roles/permissions:** `profiles.role` (`admin` / `member`) is already modeled and used to gate project deletion — extend the RLS policies in `schema.sql` to restrict more actions per role.
- **New stage-level fields** (e.g. assigned contractor, due date): add a column to `stages`, extend `types/index.ts`, surface it in `StageWeightEditor` or the stage card in `ProjectDetailClient`.
- **Charts/analytics:** `recharts` is already a dependency — add a trend view using historical snapshots (you'd want a `progress_history` table with a periodic snapshot trigger or cron).
- **Multi-tenant / company scoping:** add a `company_id` to `profiles` and `projects`, and tighten the RLS policies from "any authenticated user" to "same company_id".

---

## 8. Design system

- **Palette:** white background, deep navy (`#152e59`) primary accent, soft navy-tinted grays for secondary text/surfaces, semantic green/amber/red for progress states — defined in `tailwind.config.ts` under `colors.navy`.
- **Touch targets:** all interactive controls are ≥44px tall (buttons, inputs, slider thumbs sized to 28px with generous hit area).
- **Cards:** `rounded-2xl` with a soft layered shadow (`shadow-card` / `shadow-card-hover`).
- **Responsive:** single column on mobile, 2–3 column project grid from `sm:`/`lg:` breakpoints up; safe-area padding utilities (`.pt-safe`, `.pb-safe`) for iPhone notch/home-indicator.

---

## 9. Notes on this build

- Verified: `npx tsc --noEmit` passes and `npm run build` completes successfully (production build produces all 8 routes with no errors).
- The Google Fonts (`Inter`) fetch in `app/layout.tsx` requires internet access at **build time**; any normal deploy host (Vercel, Netlify, your own CI) has this. If you ever build in a fully offline environment, swap the `next/font/google` import for a system font stack.
- PDF generation runs server-side in the `/api/reports/pdf` route; it downloads each referenced photo from Supabase Storage and inlines it as base64 so the report is a single portable file. For very photo-heavy projects it caps at the 30 most recent photos to keep generation time reasonable — raise the `.limit(30)` in `app/api/reports/pdf/route.ts` if needed.
