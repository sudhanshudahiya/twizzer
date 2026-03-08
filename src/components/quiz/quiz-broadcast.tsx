"use client";

import { useState, useCallback } from "react";
import { useRealtimeBroadcast } from "@/hooks/use-realtime-broadcast";

interface QuizBroadcastEvent extends Record<string, unknown> {
  type: "next_question" | "quiz_started" | "quiz_ended" | "timer_sync";
  questionIndex?: number;
  timeRemaining?: number;
  timestamp: string;
}

interface QuizBroadcastHostProps {
  quizId: string;
  totalQuestions: number;
}

/**
 * Host controls for broadcasting quiz events to all participants.
 * The host can start the quiz, advance questions, and end the quiz.
 */
export function QuizBroadcastHost({ quizId, totalQuestions }: QuizBroadcastHostProps) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [quizStarted, setQuizStarted] = useState(false);

  const { send, isSubscribed } = useRealtimeBroadcast<QuizBroadcastEvent>({
    channelName: `quiz-${quizId}-broadcast`,
    event: "quiz-control",
    onMessage: () => {
      // Host also receives their own broadcasts
    },
  });

  const startQuiz = useCallback(async () => {
    setQuizStarted(true);
    setCurrentQuestion(0);
    await send({
      type: "quiz_started",
      questionIndex: 0,
      timestamp: new Date().toISOString(),
    });
  }, [send]);

  const nextQuestion = useCallback(async () => {
    const next = currentQuestion + 1;
    if (next < totalQuestions) {
      setCurrentQuestion(next);
      await send({
        type: "next_question",
        questionIndex: next,
        timestamp: new Date().toISOString(),
      });
    }
  }, [currentQuestion, totalQuestions, send]);

  const endQuiz = useCallback(async () => {
    setQuizStarted(false);
    await send({
      type: "quiz_ended",
      timestamp: new Date().toISOString(),
    });
  }, [send]);

  return (
    <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Host Controls</h3>
        <span
          className={`text-xs ${isSubscribed ? "text-green-600" : "text-gray-400"}`}
        >
          {isSubscribed ? "Connected" : "Connecting..."}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-2">
        {!quizStarted ? (
          <button
            onClick={startQuiz}
            className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
          >
            Start Quiz
          </button>
        ) : (
          <>
            <button
              onClick={nextQuestion}
              disabled={currentQuestion >= totalQuestions - 1}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Next Question ({currentQuestion + 1}/{totalQuestions})
            </button>
            <button
              onClick={endQuiz}
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              End Quiz
            </button>
          </>
        )}
      </div>
    </div>
  );
}

interface QuizBroadcastListenerProps {
  quizId: string;
  onQuizStarted?: () => void;
  onNextQuestion?: (questionIndex: number) => void;
  onQuizEnded?: () => void;
}

/**
 * Participant-side listener for quiz broadcast events.
 * Receives quiz control events from the host.
 */
export function QuizBroadcastListener({
  quizId,
  onQuizStarted,
  onNextQuestion,
  onQuizEnded,
}: QuizBroadcastListenerProps) {
  const [lastEvent, setLastEvent] = useState<QuizBroadcastEvent | null>(null);

  useRealtimeBroadcast<QuizBroadcastEvent>({
    channelName: `quiz-${quizId}-broadcast`,
    event: "quiz-control",
    onMessage: (event) => {
      setLastEvent(event);
      switch (event.type) {
        case "quiz_started":
          onQuizStarted?.();
          break;
        case "next_question":
          if (event.questionIndex !== undefined) {
            onNextQuestion?.(event.questionIndex);
          }
          break;
        case "quiz_ended":
          onQuizEnded?.();
          break;
      }
    },
  });

  return (
    <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <h3 className="text-sm font-medium text-gray-500">Quiz Status</h3>
      <p className="mt-1 text-sm">
        {lastEvent
          ? `Last event: ${lastEvent.type.replace(/_/g, " ")}`
          : "Waiting for quiz to start..."}
      </p>
    </div>
  );
}
