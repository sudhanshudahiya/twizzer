# Twizzer

Live quizzes on Twitter. Built with Next.js, Supabase, and Vercel.

## Stack

- **Next.js 16** — App Router, TypeScript, Tailwind CSS
- **Supabase** — Database, Auth, Realtime
- **Vercel** — Deployment

## Supabase Realtime

This app uses three Supabase Realtime features:

### Postgres Changes

Subscribe to database changes in real-time. Used for:
- Live quiz list updates (new quizzes, status changes)
- Real-time scoreboard updates
- Participant tracking

```tsx
import { useRealtimeTable } from "@/hooks/use-realtime-table";

function LiveQuizList() {
  const { data: quizzes } = useRealtimeTable({
    table: "quizzes",
    filter: "status=eq.live",
  });
  // quizzes updates automatically on INSERT/UPDATE/DELETE
}
```

### Broadcast

Ephemeral events for quiz control (not persisted):
- Host advancing to next question
- Timer synchronization
- Quiz start/end signals

```tsx
import { useRealtimeBroadcast } from "@/hooks/use-realtime-broadcast";

const { send } = useRealtimeBroadcast({
  channelName: `quiz-${quizId}`,
  event: "quiz-control",
  onMessage: (event) => handleQuizEvent(event),
});
```

### Presence

Track who's online in a quiz session:

```tsx
import { useRealtimePresence } from "@/hooks/use-realtime-presence";

const { onlineUsers, onlineCount } = useRealtimePresence({
  channelName: `quiz-${quizId}-presence`,
  userState: { user_id: "...", display_name: "Player 1", online_at: "..." },
});
```

## Setup

1. Copy `.env.local.example` to `.env.local` and fill in your Supabase credentials
2. Run the migration in `supabase/migrations/00001_create_quiz_tables.sql`
3. Enable Realtime on the quiz tables in your Supabase dashboard

```bash
npm install
npm run dev
```

## Testing

```bash
npm test          # Run once
npm run test:watch  # Watch mode
```

## Deploy

Deploy to Vercel — set the Supabase env vars in your project settings.
