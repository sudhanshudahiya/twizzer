# Twizzer

Quizzes on Twitter — create, share, and take quizzes directly through Twitter.

## Tech Stack

| Layer        | Technology                        |
| ------------ | --------------------------------- |
| Framework    | [Next.js](https://nextjs.org) (App Router) |
| Database     | [Supabase](https://supabase.com) (Postgres + Auth + Realtime) |
| Hosting      | [Vercel](https://vercel.com)      |
| Language     | TypeScript                        |
| Styling      | Tailwind CSS                      |

## Prerequisites

- [Node.js](https://nodejs.org) 18.17 or later
- [pnpm](https://pnpm.io) (recommended) or npm
- A [Supabase](https://supabase.com) account (free tier works)
- A [Vercel](https://vercel.com) account (free tier works)

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/<your-org>/twizzer.git
cd twizzer
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Set up Supabase

1. Create a new project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Copy your project's **URL** and **anon key** from **Settings → API**.
3. (Optional) Run any migrations in `supabase/migrations/` against your project:

```bash
npx supabase db push
```

### 4. Configure environment variables

Copy the example env file and fill in your values:

```bash
cp .env.example .env.local
```

Required variables:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
```

### 5. Run the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
twizzer/
├── app/              # Next.js App Router pages and layouts
├── components/       # Reusable React components
├── lib/              # Shared utilities and Supabase client
├── supabase/
│   └── migrations/   # Database migrations
├── public/           # Static assets
├── .env.example      # Environment variable template
├── next.config.ts    # Next.js configuration
├── tailwind.config.ts
└── tsconfig.json
```

## Deployment

### Deploy to Vercel (recommended)

1. Push your repository to GitHub.
2. Import the project at [vercel.com/new](https://vercel.com/new).
3. Add the environment variables listed above in the Vercel dashboard under **Settings → Environment Variables**.
4. Deploy — Vercel auto-detects Next.js and handles the rest.

Subsequent pushes to `main` trigger automatic deployments.

### Manual / self-hosted

```bash
pnpm build   # produces .next/
pnpm start   # starts production server on port 3000
```

## Environment Variables Reference

| Variable                          | Required | Description                     |
| --------------------------------- | -------- | ------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`        | Yes      | Supabase project URL            |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`   | Yes      | Supabase anonymous/public key   |
| `SUPABASE_SERVICE_ROLE_KEY`       | No       | Service role key (server-side only, never expose to client) |

## Contributing

1. Create a feature branch: `git checkout -b feat/my-feature`
2. Make your changes and commit with clear messages.
3. Open a pull request targeting `main`.

## License

MIT