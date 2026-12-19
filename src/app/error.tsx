"use client";
import { useEffect } from "react";
import Link from "next/link";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-24 sm:px-6" role="alert">
      <p className="eyebrow mb-3">Error</p>
      <h1 className="text-3xl font-semibold">Something went wrong rendering this view.</h1>
      <p className="mt-3 max-w-lg text-ink-2">Your data has not been changed — TELLURIVIA only reads public files. Try again, or return to a stable page.</p>
      <div className="mt-8 flex gap-3">
        <button className="btn btn-primary" onClick={reset}>
          Try again
        </button>
        <Link href="/" className="btn btn-secondary">
          Home
        </Link>
      </div>
    </div>
  );
}
