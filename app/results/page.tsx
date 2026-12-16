import { ResultsPlaceholder } from "@/components/ResultsPlaceholder";

export default function ResultsPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 bg-white px-4 py-10 text-zinc-900 md:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Your results</h1>
      <ResultsPlaceholder />
    </main>
  );
}
