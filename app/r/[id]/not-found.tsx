import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-16">
      <h1 className="text-3xl font-semibold text-zinc-900">Report not found</h1>
      <p className="mt-3 text-zinc-700">
        This link may be mistyped. You can{" "}
        <Link href="/" className="font-medium text-emerald-800 underline underline-offset-4">
          run a new report
        </Link>{" "}
        in about two minutes.
      </p>
    </main>
  );
}
