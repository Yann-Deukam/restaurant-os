
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getCurrentUser,
  logoutUser,
} from "@/lib/appwrite/auth.service";

interface CurrentUser {
  userId: string;
  name: string;
  email: string;
  emailVerification: boolean;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((currentUser) => {
        if (!active) return;

        if (!currentUser) {
          router.replace("/login");
          return;
        }

        setUser(currentUser);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    try {
      await logoutUser();
      router.replace("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  }

  if (loading || !user) {
    return (
      <main className="flex h-dvh items-center justify-center bg-[#FAFAFA] text-sm text-neutral-500">
        Loading your workspace...
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-[#FAFAFA] text-neutral-900">
      <header className="flex h-16 items-center justify-between border-b border-neutral-200 bg-white px-6">
        <h1 className="text-base font-semibold tracking-tight">
          Restaurant OS
        </h1>

        <button
          onClick={handleLogout}
          className="text-sm font-medium text-neutral-600 transition hover:text-neutral-900"
        >
          Sign out
        </button>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-12">
        <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
          Workspace
        </p>

        <h2 className="mt-2 text-2xl font-semibold tracking-tight">
          Welcome, {user.name}
        </h2>

        <p className="mt-2 text-sm text-neutral-500">
          You are successfully signed in to Restaurant OS.
        </p>

        <div className="mt-8 border border-neutral-200 bg-white p-6">
          <p className="text-xs text-neutral-400">Authenticated account</p>
          <p className="mt-2 text-sm font-medium">{user.email}</p>

          <div className="mt-4 flex items-center gap-2 text-xs text-neutral-600">
            <span className="h-2 w-2 rounded-full bg-neutral-900" />
            Email verified
          </div>
        </div>
      </section>
    </main>
  );
}
