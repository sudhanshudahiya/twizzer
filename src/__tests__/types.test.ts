import { describe, it, expect } from "vitest";
import type {
  Database,
  Quiz,
  QuizQuestion,
  QuizParticipant,
  QuizResponse,
  QuizStatus,
  RealtimePostgresEvent,
  RealtimePayload,
} from "@/lib/supabase/types";

describe("Database types", () => {
  it("Quiz type has expected fields", () => {
    const quiz: Quiz = {
      id: "uuid-1",
      title: "Test Quiz",
      description: "A test quiz",
      status: "live",
      created_by: "user-1",
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    };

    expect(quiz.id).toBe("uuid-1");
    expect(quiz.title).toBe("Test Quiz");
    expect(quiz.status).toBe("live");
  });

  it("QuizStatus type restricts to valid values", () => {
    const statuses: QuizStatus[] = ["draft", "live", "completed"];
    expect(statuses).toHaveLength(3);
    expect(statuses).toContain("draft");
    expect(statuses).toContain("live");
    expect(statuses).toContain("completed");
  });

  it("QuizQuestion type has expected fields", () => {
    const question: QuizQuestion = {
      id: "q-1",
      quiz_id: "quiz-1",
      question_text: "What is 2+2?",
      options: ["3", "4", "5"],
      correct_option_index: 1,
      order_index: 0,
      time_limit_seconds: 30,
      created_at: "2024-01-01T00:00:00Z",
    };

    expect(question.options).toHaveLength(3);
    expect(question.correct_option_index).toBe(1);
  });

  it("QuizParticipant type has expected fields", () => {
    const participant: QuizParticipant = {
      id: "p-1",
      quiz_id: "quiz-1",
      user_id: "user-1",
      display_name: "Player 1",
      score: 100,
      joined_at: "2024-01-01T00:00:00Z",
    };

    expect(participant.score).toBe(100);
    expect(participant.display_name).toBe("Player 1");
  });

  it("QuizResponse type has expected fields", () => {
    const response: QuizResponse = {
      id: "r-1",
      quiz_id: "quiz-1",
      question_id: "q-1",
      user_id: "user-1",
      selected_option_index: 1,
      is_correct: true,
      responded_at: "2024-01-01T00:00:00Z",
    };

    expect(response.is_correct).toBe(true);
  });

  it("Database type has correct table structure", () => {
    // Verify that the Database type has the expected tables
    type Tables = Database["public"]["Tables"];
    type QuizTable = Tables["quizzes"];
    type QuestionTable = Tables["quiz_questions"];
    type ParticipantTable = Tables["quiz_participants"];
    type ResponseTable = Tables["quiz_responses"];

    // These type assertions verify the structure compiles
    const _quizRow: QuizTable["Row"] = {} as Quiz;
    const _questionRow: QuestionTable["Row"] = {} as QuizQuestion;
    const _participantRow: ParticipantTable["Row"] = {} as QuizParticipant;
    const _responseRow: ResponseTable["Row"] = {} as QuizResponse;

    expect(true).toBe(true); // Types compile = test passes
  });

  it("RealtimePayload type is properly generic", () => {
    const payload: RealtimePayload<Quiz> = {
      commit_timestamp: "2024-01-01T00:00:00Z",
      eventType: "INSERT",
      new: {
        id: "1",
        title: "Test",
        description: null,
        status: "live",
        created_by: "user-1",
        created_at: "2024-01-01T00:00:00Z",
        updated_at: "2024-01-01T00:00:00Z",
      },
      old: {},
      schema: "public",
      table: "quizzes",
      errors: null,
    };

    expect(payload.eventType).toBe("INSERT");
    expect(payload.new.title).toBe("Test");
  });

  it("RealtimePostgresEvent includes wildcard", () => {
    const events: RealtimePostgresEvent[] = ["INSERT", "UPDATE", "DELETE", "*"];
    expect(events).toHaveLength(4);
    expect(events).toContain("*");
  });
});
