# LOCKIN — Personal Operating System

LOCKIN is an AI-powered Personal Intelligence, Productivity, and Career Growth Operating System built with React, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, and Supabase.

## Architecture Overview
- **Frontend**: React + TypeScript + Vite + Tailwind CSS v4 (`#123C32` Deep Emerald, `#102E27` Dark Forest, `#E9DFC9` Warm Beige, `#B69A55` Muted Gold, `#F5F0E5` Soft Cream).
- **Pure Intelligence Engines (`src/engines/`)**:
  - `academicEngine.ts`: Configurable grading scales, CIE/internal tracking, SGPA/CGPA calculations, What-If prediction simulator, and study allocation recommendations.
  - `priorityEngine.ts`: Top 3 daily priority ranking using deadline urgency, goal alignment, academic risk, and postponement history.
  - `plannerEngine.ts`: Adaptive scheduling around sleep, weekly timetable, and locked vs. flexible sessions, plus capacity overflow detection and reviewable timetable text import.
  - `analyticsEngine.ts`: Transparent 6-factor productivity scoring, behavioral pattern detection, and Past → Present → Potential comparisons.
  - `careerEngine.ts`: Transparent 5-pillar placement readiness model, DSA weak-topic detection, and revision tracking.
  - `ceoReviewEngine.ts`: 15-point Weekly CEO Review generator.
  - `insightsEngine.ts`: Cross-module real-data observations and actionable recommendations.
- **Data & Auth Layer (`src/services/`, `supabase/`)**:
  - Normalized PostgreSQL schema in `supabase/migrations/001_initial_schema.sql` with strict Row Level Security in `supabase/migrations/002_rls_policies.sql`.
  - Server-side AI proxy in `supabase/functions/ai-mentor/index.ts` (never exposes LLM keys to the frontend) with a deterministic data-driven fallback when no cloud AI key is configured.
  - Dual-mode persistence: runs in **Local Workspace Mode** immediately if `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are not set, and switches to full multi-user **Supabase Auth + PostgreSQL** when configured.

## Setup Instructions
1. Install dependencies:
   ```bash
   npm install
   ```
2. Run development server:
   ```bash
   npm run dev
   ```
3. Run tests & typecheck:
   ```bash
   npm test
   npx tsc --noEmit
   npm run build
   ```

## Environment Variables (`.env`)
Copy `.env.example` to `.env` to enable Supabase Cloud Auth & PostgreSQL:
- `VITE_SUPABASE_URL`: Your Supabase project URL.
- `VITE_SUPABASE_ANON_KEY`: Your Supabase anonymous/public key.
- Server-side AI keys (`GEMINI_API_KEY` or `OPENAI_API_KEY`) must be set in **Supabase Edge Function secrets**, never in frontend `.env` files.

## Known Limitations
- External integrations (Google Calendar, GitHub, LeetCode) are marked **Not Connected** until OAuth/API credentials are configured; manual entry and reviewable timetable text import are active.
- Image/PDF timetable OCR is not active without a vision API key; text/CSV timetable import with pre-save review is supported out of the box.
