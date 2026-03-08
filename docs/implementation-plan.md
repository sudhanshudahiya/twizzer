# Twizzer — MVP Implementation Plan

## Goal

Adopt Next.js + Supabase + Vercel as the MVP stack for Twizzer (quizzes on Twitter).

## Stack Decision

| Layer      | Technology                                    | Status       |
| ---------- | --------------------------------------------- | ------------ |
| Framework  | Next.js (App Router)                          | In Progress  |
| Database   | Supabase (Postgres + Auth + Realtime)         | Not Started  |
| Hosting    | Vercel                                        | **Deferred** |
| Language   | TypeScript                                    | In Progress  |
| Styling    | Tailwind CSS                                  | In Progress  |

## Implementation Phases

### Phase 1: Project Scaffolding ✅

- [x] Initialize Next.js project with TypeScript and Tailwind CSS
- [x] Set up project structure (`app/`, `components/`, `lib/`)
- [x] Configure ESLint and formatting
- [x] Create initial README with project overview

### Phase 2: Core Application (Current Focus)

- [ ] Set up Supabase client and environment configuration
- [ ] Implement authentication (Supabase Auth)
- [ ] Design and create database schema for quizzes
- [ ] Build quiz creation flow
- [ ] Build quiz-taking flow
- [ ] Integrate Twitter/X API for sharing and poll results

### Phase 3: Polish & Testing

- [ ] Add error handling and loading states
- [ ] Write tests for core flows
- [ ] Responsive design pass
- [ ] Accessibility audit

### Phase 4: Deployment ⏸️ DEFERRED

> **Status: Deferred** — Deployment to Vercel is deferred until core application
> functionality (Phases 2–3) is sufficiently developed and ready for production.
>
> **Rationale:** Deploying a Hello World app provides minimal value. The team
> should focus engineering effort on building core quiz and Twitter integration
> features first. Deployment will be straightforward once the app is functional
> thanks to Vercel's native Next.js support.

- [ ] ~~Deploy initial Hello World to Vercel~~
- [ ] Configure production environment variables
- [ ] Set up CI/CD pipeline (Vercel auto-deploys from `main`)
- [ ] Configure custom domain (if applicable)
- [ ] Set up monitoring and error tracking

## Deployment Prerequisites (for when Phase 4 is unblocked)

Before deploying, ensure:

1. Core quiz creation and taking flows are functional
2. Supabase database schema is stable
3. Authentication is working
4. Environment variables are documented and `.env.example` is complete
5. Basic test coverage exists for critical paths

## Notes

- The Twitter/X API tier analysis is documented in `docs/twitter-api-analysis.md`
- Basic tier ($200/mo) is recommended for MVP — covers all required endpoints
- Vercel deployment is a one-click operation once the app is ready; deferring it costs nothing
