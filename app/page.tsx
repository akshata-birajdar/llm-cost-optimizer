import { WorkloadForm } from "@/components/WorkloadForm";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 bg-white px-4 py-10 text-zinc-900 md:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">
        Find out how much you overpay for LLM APIs
      </h1>
      <p className="mt-3 mb-8 text-lg text-zinc-700">
        Describe your monthly usage and see what the same work would cost on the
        right model, with caching and batching applied.
      </p>
      <WorkloadForm />
    </main>
  );
}
