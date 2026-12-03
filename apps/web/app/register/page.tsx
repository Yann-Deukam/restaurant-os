"use client";

import { useState, type FormEvent } from "react";
import { registerUser } from "@/lib/appwrite/auth.service";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    try {
      setLoading(true);

      await registerUser({ name, email, password });
      setSuccess(true);
    } catch (err) {
      console.error("Registration error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue pendant l'inscription.",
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
          {success ? (
            <div className="py-5 text-center">
              <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full border border-neutral-300 text-lg">
                ✓
              </div>

              <h2 className="text-lg font-semibold">
                Check your inbox
              </h2>

              <p className="mt-3 text-sm leading-6 text-neutral-600">
                Your account has been created. We sent a verification link to{" "}
                <strong className="break-all text-neutral-900">{email}</strong>.
                Open the email and follow the link to verify your address.
              </p>

              <p className="mt-4 text-xs text-neutral-400">
                Check your spam folder if you cannot find the email.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-5">
                <h2 className="text-lg font-semibold tracking-tight">
                  Create your account
                </h2>

                <p className="mt-1 text-sm text-neutral-500">
                  Get started with Restaurant OS.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label htmlFor="name" className={labelClass}>
                    Full name
                  </label>
                  <input
                    id="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Your full name"
                    className={inputClass}
                  />
                </div>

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
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 8 characters"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="confirmPassword" className={labelClass}>
                    Confirm password
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Enter your password again"
                    className={inputClass}
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="border border-neutral-300 bg-neutral-50 p-3 text-xs text-neutral-800"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-11 w-full items-center justify-center bg-neutral-900 px-4 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Creating account..." : "Create account"}
                </button>
              </form>
            </>
          )}
        </section>

        <footer className="mt-5 text-center text-[11px] text-neutral-400">
          Secure workspace · Restaurant OS
        </footer>
      </div>
    </main>
  );
}