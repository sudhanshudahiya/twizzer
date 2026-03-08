# Twizzer

Quizzes on Twitter.

## Tech Stack

- **Framework:** [Next.js](https://nextjs.org/) (App Router)
- **Auth & Database:** [Supabase](https://supabase.com/)
- **Hosting:** [Vercel](https://vercel.com/)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/)

## Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com/) project
- A [Twitter Developer](https://developer.twitter.com/) app

### 1. Clone and Install

```bash
git clone <repo-url>
cd twizzer
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env.local
```

Edit `.env.local` with your Supabase project URL and anon key from the [Supabase Dashboard](https://supabase.com/dashboard).

### 3. Set Up Twitter OAuth in Supabase

1. Go to [Twitter Developer Portal](https://developer.twitter.com/) and create an app
2. Set the callback URL to: `https://<your-supabase-ref>.supabase.co/auth/v1/callback`
3. Copy the **API Key** and **API Secret**
4. In Supabase Dashboard → Authentication → Providers → Twitter, enable the provider and paste the credentials

### 4. Run the Dev Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project Structure

```
src/
├── app/
│   ├── auth/
│   │   ├── callback/route.ts    # OAuth callback handler
│   │   ├── login/page.tsx       # Twitter login page
│   │   ├── logout/route.ts      # Sign-out handler
│   │   └── auth-code-error/     # OAuth error page
│   ├── protected/page.tsx       # Authenticated user page
│   ├── layout.tsx
│   └── page.tsx                 # Home page
├── components/
│   └── logout-button.tsx
├── lib/
│   └── supabase/
│       ├── client.ts            # Browser client
│       ├── server.ts            # Server client
│       └── middleware.ts        # Session refresh middleware
└── middleware.ts                # Next.js middleware entry
```
