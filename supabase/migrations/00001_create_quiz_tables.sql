-- Twizzer Quiz Tables
-- These tables support real-time quiz functionality via Supabase Realtime.
-- Realtime is enabled on all tables to support live updates.

-- Quiz status enum
create type quiz_status as enum ('draft', 'live', 'completed');

-- Quizzes table
create table quizzes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  status quiz_status not null default 'draft',
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Quiz questions table
create table quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references quizzes(id) on delete cascade,
  question_text text not null,
  options jsonb not null default '[]'::jsonb,
  correct_option_index int not null default 0,
  order_index int not null default 0,
  time_limit_seconds int not null default 30,
  created_at timestamptz not null default now()
);

-- Quiz participants table
create table quiz_participants (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references quizzes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  score int not null default 0,
  joined_at timestamptz not null default now(),
  unique(quiz_id, user_id)
);

-- Quiz responses table
create table quiz_responses (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references quizzes(id) on delete cascade,
  question_id uuid not null references quiz_questions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  selected_option_index int not null,
  is_correct boolean not null default false,
  responded_at timestamptz not null default now(),
  unique(question_id, user_id)
);

-- Indexes for common queries
create index idx_quizzes_status on quizzes(status);
create index idx_quizzes_created_by on quizzes(created_by);
create index idx_quiz_questions_quiz_id on quiz_questions(quiz_id);
create index idx_quiz_participants_quiz_id on quiz_participants(quiz_id);
create index idx_quiz_responses_quiz_id on quiz_responses(quiz_id);
create index idx_quiz_responses_question_id on quiz_responses(question_id);

-- Auto-update updated_at timestamp
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger quizzes_updated_at
  before update on quizzes
  for each row
  execute function update_updated_at();

-- Enable Row Level Security
alter table quizzes enable row level security;
alter table quiz_questions enable row level security;
alter table quiz_participants enable row level security;
alter table quiz_responses enable row level security;

-- RLS Policies

-- Quizzes: anyone can read live quizzes, owners can manage their own
create policy "Anyone can view live quizzes"
  on quizzes for select
  using (status = 'live' or created_by = auth.uid());

create policy "Authenticated users can create quizzes"
  on quizzes for insert
  to authenticated
  with check (created_by = auth.uid());

create policy "Owners can update their quizzes"
  on quizzes for update
  to authenticated
  using (created_by = auth.uid());

create policy "Owners can delete their quizzes"
  on quizzes for delete
  to authenticated
  using (created_by = auth.uid());

-- Questions: readable if quiz is live or owned
create policy "Anyone can view questions for live quizzes"
  on quiz_questions for select
  using (
    exists (
      select 1 from quizzes
      where quizzes.id = quiz_questions.quiz_id
        and (quizzes.status = 'live' or quizzes.created_by = auth.uid())
    )
  );

create policy "Quiz owners can manage questions"
  on quiz_questions for all
  to authenticated
  using (
    exists (
      select 1 from quizzes
      where quizzes.id = quiz_questions.quiz_id
        and quizzes.created_by = auth.uid()
    )
  );

-- Participants: anyone can see who's in a live quiz
create policy "Anyone can view participants in live quizzes"
  on quiz_participants for select
  using (
    exists (
      select 1 from quizzes
      where quizzes.id = quiz_participants.quiz_id
        and quizzes.status = 'live'
    )
  );

create policy "Authenticated users can join quizzes"
  on quiz_participants for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Participants can update their own record"
  on quiz_participants for update
  to authenticated
  using (user_id = auth.uid());

-- Responses: users can only see/create their own
create policy "Users can view their own responses"
  on quiz_responses for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can submit responses"
  on quiz_responses for insert
  to authenticated
  with check (user_id = auth.uid());

-- Enable Realtime on all quiz tables
-- This is done in the Supabase dashboard or via:
alter publication supabase_realtime add table quizzes;
alter publication supabase_realtime add table quiz_questions;
alter publication supabase_realtime add table quiz_participants;
alter publication supabase_realtime add table quiz_responses;
