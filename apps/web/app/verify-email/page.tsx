
"use client";

import { useEffect, useRef, useState } from "react";
import { completeEmailVerification } from "@/lib/appwrite/auth.service";

export default function VerifyEmailPage() {
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Vérification de votre adresse email...");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function verify() {
      const params = new URLSearchParams(window.location.search);
      const userId = params.get("userId");
      const secret = params.get("secret");

      if (!userId || !secret) {
        setStatus("error");
        setMessage("Le lien de vérification est invalide ou incomplet.");
        return;
      }

      try {
        await completeEmailVerification(userId, secret);
        setStatus("success");
        setMessage("Votre adresse email a été vérifiée avec succès.");
      } catch (error) {
        console.error("Email verification error:", error);
        setStatus("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "Impossible de vérifier votre adresse email.",
        );
      }
    }

    void verify();
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div
          className={`mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full text-xl ${
            status === "success"
              ? "bg-emerald-100 text-emerald-700"
              : status === "error"
                ? "bg-red-100 text-red-700"
                : "bg-blue-100 text-blue-700"
          }`}
        >
          {status === "loading" ? "…" : status === "success" ? "✓" : "!"}
        </div>

        <h1 className="text-xl font-bold text-slate-900">
          Restaurant OS
        </h1>

        <p className="mt-4 text-sm leading-6 text-slate-600">
          {message}
        </p>

        {status === "success" && (
          <p className="mt-5 text-sm text-slate-500">
            Votre adresse est confirmée. Vous pourrez maintenant vous connecter.
          </p>
        )}

        {status === "error" && (
          <p className="mt-5 text-xs text-slate-400">
            Vérifiez que le lien n'a pas expiré et que vous utilisez le bon compte.
          </p>
        )}
      </div>
    </main>
  );
}
