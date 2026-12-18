
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { account } from "@/lib/appwrite/client";

type SessionStatus = "checking" | "authenticated" | "error";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<SessionStatus>("checking");

  const verifySession = useCallback(async () => {
    setStatus("checking");

    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    try {
      await Promise.race([
        account.get(),
        new Promise<never>((_, reject) => {
          timeoutId = setTimeout(
            () => reject(new Error("SESSION_CHECK_TIMEOUT")),
            15000,
          );
        }),
      ]);

      setStatus("authenticated");
    } catch (error) {
      console.error("Session verification failed:", error);

      const appwriteError = error as { code?: number };

      if (appwriteError.code === 401) {
        router.replace("/login");
        return;
      }

      setStatus("error");
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }, [router]);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  if (status === "checking") {
    return (
      <main className="flex h-dvh items-center justify-center bg-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-7 w-7 animate-spin rounded-full border-2 border-neutral-200 border-t-black" />
          <p className="text-sm text-neutral-500">
            Vérification de votre session...
          </p>
        </div>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="flex h-dvh items-center justify-center bg-neutral-50 p-6">
        <div className="w-full max-w-sm border border-neutral-200 bg-white p-7">
          <h1 className="text-lg font-semibold">
            Impossible de vérifier votre session
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            Appwrite ne répond pas correctement. Vérifiez votre connexion et
            réessayez.
          </p>
          <button
            onClick={verifySession}
            className="mt-6 w-full bg-black px-4 py-3 text-sm font-medium text-white"
          >
            Réessayer
          </button>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
