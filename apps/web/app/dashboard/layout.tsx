
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { account } from "@/lib/appwrite/client";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function verifySession() {
      try {
        await account.get();

        if (mounted) {
          setChecking(false);
        }
      } catch {
        router.replace("/login");
      }
    }

    verifySession();

    return () => {
      mounted = false;
    };
  }, [router]);

  if (checking) {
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

  return <>{children}</>;
}
