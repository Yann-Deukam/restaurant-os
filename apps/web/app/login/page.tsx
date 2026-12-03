
"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { loginUser } from "@/lib/appwrite/auth.service";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    try {
      setLoading(true);

      await loginUser(email, password);

      window.location.href = "/dashboard";
    } catch (err) {
      console.error("Login error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "h-11 w-full rounded-md border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900";

  const labelClass =
    "mb-1.5 block text-xs font-medium text-neutral-700";

  return (
    <main className="flex h-dvh w-full items-center justify-center overflow-hidden bg-[#FAFAFA] px-4 py-4 text-neutral-900">
      <div className="flex w-full max-w-110 flex-col">
        <header className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center border border-neutral-900 bg-neutral-900 text-sm font-semibold text-white">
            R
          </div>

          <h1 className="text-xl font-semibold tracking-tight">
            Restaurant OS
          </h1>

          <p className="mt-1 text-xs text-neutral-500">
            Restaurant management, simplified.
          </p>
        </header>

        <section className="border border-neutral-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6">
            <h2 className="text-lg font-semibold tracking-tight">
              Welcome back
            </h2>

            <p className="mt-1 text-sm text-neutral-500">
              Sign in to access your workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className={labelClass}>
                Email address
              </label>

              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="password" className={labelClass}>
                Password
              </label>

              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Your password"
                className={inputClass}
              />
            </div>

            {error && (
              <p
                role="alert"
                className="border border-neutral-300 bg-neutral-50 p-3 text-xs leading-5 text-neutral-800"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-11 w-full items-center justify-center bg-neutral-900 px-4 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div className="mt-6 border-t border-neutral-100 pt-5 text-center">
            <p className="text-sm text-neutral-500">
              Don't have an account?{" "}
              <Link
                href="/register"
                className="font-medium text-neutral-900 underline underline-offset-4 hover:text-neutral-600"
              >
                Create one
              </Link>
            </p>
          </div>
        </section>

        <footer className="mt-5 text-center text-[11px] text-neutral-400">
          Secure workspace · Restaurant OS
        </footer>
      </div>
    </main>
  );
}
