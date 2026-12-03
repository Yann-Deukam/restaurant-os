"use client";

import { useState } from "react";
import { apiRequest } from "@/lib/api/client";

interface AuthResponse {
  success: boolean;
  user: {
    id: string;
    name: string;
    email: string;
    emailVerification: boolean;
  };
}

export default function AuthTestPage() {
  const [user, setUser] = useState<AuthResponse["user"] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function testAuthentication() {
    setLoading(true);
    setError("");
    setUser(null);

    try {
      const result = await apiRequest<AuthResponse>("/auth/me");
      setUser(result.user);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#FAFAFA] px-4 text-neutral-900">
      <section className="w-full max-w-md border border-neutral-200 bg-white p-7">
        <div className="mb-7">
          <div className="mb-3 flex h-9 w-9 items-center justify-center bg-neutral-900 font-semibold text-white">
            R
          </div>

          <h1 className="text-xl font-semibold tracking-tight">
            API Authentication Test
          </h1>

          <p className="mt-2 text-sm text-neutral-500">
            Vérifions la communication entre Appwrite, Next.js et Express.
          </p>
        </div>

        <button
          onClick={testAuthentication}
          disabled={loading}
          className="flex h-11 w-full items-center justify-center bg-neutral-900 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:opacity-50"
        >
          {loading ? "Vérification..." : "Test authentication"}
        </button>

        {error && (
          <div className="mt-5 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {user && (
          <div className="mt-5 border border-neutral-200 p-4">
            <p className="mb-3 text-sm font-semibold">
              Authentification réussie
            </p>

            <div className="space-y-2 text-sm">
              <p>
                <span className="text-neutral-500">User ID:</span>{" "}
                {user.id}
              </p>
              <p>
                <span className="text-neutral-500">Name:</span>{" "}
                {user.name}
              </p>
              <p>
                <span className="text-neutral-500">Email:</span>{" "}
                {user.email}
              </p>
              <p>
                <span className="text-neutral-500">Email verified:</span>{" "}
                {user.emailVerification ? "Yes" : "No"}
              </p>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}