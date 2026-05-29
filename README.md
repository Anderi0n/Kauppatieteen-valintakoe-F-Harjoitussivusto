# Aalto KY Valintakoe F — Prep Platform

Interactive Finnish study and exam-preparation platform built for the **Aalto University School of Business (Kauppatieteellinen ala) Valintakoe F** entrance exam.

Built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **Recharts**, **Supabase**, and **Groq** (`llama-3.3-70b-versatile`).

## Features

- **Dashboard & Auto-Rolling Exam Countdown** — Tracks overall progress, weak topics, daily study queue, and counts down to the next upcoming June 3 exam date (automatically rolling over to the next year once exam day passes).
- **Harjoituskoe (Practice Mode)** — Topic-filtered practice, trap-question drills, weak-topic targeting, and detailed Finnish explanations.
- **Valintakoe F Simulation** — Full 80-question, 180-minute timed exam simulation with real exam scoring (`+1` correct, `-0.5` wrong, `0` blank), confidence marking, and post-exam review.
- **Aineistotehtävät (Data & Material Sets)** — 24 applied table and chart interpretation sets (72 questions, 17 rendered charts).
- **Kertausjono (Spaced Repetition)** — Automatically resurfaces missed, blank, and due questions.
- **Flashcards, Theory, Formulas & Traps** — 54 theory topics, 40 exam formulas, and 32 common exam traps with reversible learned status.
- **36-Day Study Plan, Calculator Drills & Exam-Day Checklist** — Structured daily roadmap, function-calculator practice, and digital exam logistics.
- **AI Study Coach** — Context-aware Finnish tutor powered by Groq that analyzes progress stats and walks through wrong answers step by step.
- **Optional Cloud Sync** — Works offline via `localStorage` out of the box, with optional Supabase authentication to sync progress across devices.

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   Copy `.env.example` to `.env.local` and fill in your credentials (only needed for the AI coach and cloud sync):
   ```bash
   cp .env.example .env.local
   ```

3. **Question bank:**
   The repository includes **571 questions** out of the box in `public/data/questions.sample.json` (**294** public past *Kauppatieteellisen alan yhteisvalinta* entrance exam questions from 2018–2025 + **277** original practice questions), plus **72** applied material-set questions in `public/data/materials.json`. Commercial textbook questions are excluded. The app loads `public/data/questions.json` if present and automatically falls back to `public/data/questions.sample.json`.

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

- `npm run dev` — Start local development server
- `npm run build` — Create production build
- `npm run start` — Start production server
- `npm run lint` — Run ESLint
