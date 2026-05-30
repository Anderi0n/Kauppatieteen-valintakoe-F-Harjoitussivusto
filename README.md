# Kauppatieteen valintakoe F - Harjoitussivusto

Live site: https://aalto-prep.vercel.app

I built this web app while studying for the Finnish business school joint entrance exam (Kauppatieteellisen alan yhteisvalinta / Valintakoe F) for Aalto University. Instead of jumping between exam PDFs, notebooks, and spreadsheets, I wanted one place to practice past exam questions under real scoring rules (`+1` right, `-0.5` wrong, `0` blank) and track which topics I kept getting wrong.

## What's in it

- Practice quizzes by topic, common traps, or weak areas
- Timed exam simulation (80 questions, 3 hours, real minus-point scoring)
- Data and chart interpretation sets (aineistotehtävät)
- Review queue that brings back missed and skipped questions
- Flashcards, theory notes, formula sheet, and exam traps list
- 36-day study schedule, calculator drills, and exam-day checklist
- AI tutor (Groq) that walks through wrong answers one by one
- Saves progress locally in the browser, with optional Supabase login for syncing

## Stack

Next.js 14 (App Router), TypeScript, Tailwind CSS, Recharts, Supabase, and Groq.

## Question data

`public/data/questions.sample.json` includes 571 questions: 294 from public past entrance exams (2018-2025) and 277 practice questions, plus 72 data-interpretation questions in `public/data/materials.json`. Textbook questions from my personal study bank are left out of this repo.

The app loads `public/data/questions.json` if it exists and falls back to `public/data/questions.sample.json` automatically.

## Running locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

To enable the AI tutor or Supabase sync locally, copy `.env.example` to `.env.local` and fill in your own keys.
