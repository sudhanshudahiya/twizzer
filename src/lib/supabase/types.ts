/**
 * Supabase Database type definitions for Twizzer.
 *
 * These types define the shape of the database tables used by
 * the Realtime subscriptions. In production, generate these with:
 *   npx supabase gen types typescript --project-id <project-id> > src/lib/supabase/types.ts
 */

export type QuizStatus = "draft" | "live" | "completed";

export interface Quiz {
  id: string;
  title: string;
  description: string | null;
  status: QuizStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface QuizQuestion {
  id: string;
  quiz_id: string;
  question_text: string;
  options: string[];
  correct_option_index: number;
  order_index: number;
  time_limit_seconds: number;
  created_at: string;
}

export interface QuizParticipant {
  id: string;
  quiz_id: string;
  user_id: string;
  display_name: string;
  score: number;
  joined_at: string;
}

export interface QuizResponse {
  id: string;
  quiz_id: string;
  question_id: string;
  user_id: string;
  selected_option_index: number;
  is_correct: boolean;
  responded_at: string;
}

export interface Database {
  public: {
    Tables: {
      quizzes: {
        Row: Quiz;
        Insert: Omit<Quiz, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Quiz, "id" | "created_at">>;
      };
      quiz_questions: {
        Row: QuizQuestion;
        Insert: Omit<QuizQuestion, "id" | "created_at">;
        Update: Partial<Omit<QuizQuestion, "id" | "created_at">>;
      };
      quiz_participants: {
        Row: QuizParticipant;
        Insert: Omit<QuizParticipant, "id" | "joined_at" | "score">;
        Update: Partial<Omit<QuizParticipant, "id" | "joined_at">>;
      };
      quiz_responses: {
        Row: QuizResponse;
        Insert: Omit<QuizResponse, "id" | "responded_at">;
        Update: Partial<Omit<QuizResponse, "id" | "responded_at">>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      quiz_status: QuizStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}

/**
 * Supabase Realtime payload types for Postgres Changes events.
 */
export type RealtimePostgresEvent = "INSERT" | "UPDATE" | "DELETE" | "*";

export interface RealtimePayload<T> {
  commit_timestamp: string;
  eventType: RealtimePostgresEvent;
  new: T;
  old: Partial<T>;
  schema: string;
  table: string;
  errors: string[] | null;
}
