import { LiveQuizList } from "@/components/quiz/live-quiz-list";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center bg-zinc-50 font-sans dark:bg-black">
      <main className="w-full max-w-3xl px-6 py-16">
        <header className="mb-12">
          <h1 className="text-4xl font-bold tracking-tight text-black dark:text-white">
            Twizzer
          </h1>
          <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
            Live quizzes, real-time scores.
          </p>
        </header>

        <LiveQuizList />
      </main>
    </div>
  );
}
