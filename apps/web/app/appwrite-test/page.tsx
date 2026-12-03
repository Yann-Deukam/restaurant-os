
"use client";

import { useEffect, useState } from "react";
import { client } from "@/lib/appwrite/client";

export default function AppwriteTestPage() {
  const [status, setStatus] = useState("Connexion en cours...");

  useEffect(() => {
    client.ping()
      .then(() => setStatus("Connexion Appwrite réussie !"))
      .catch((error) => {
        console.error("Appwrite connection error:", error);
        setStatus("Échec de la connexion Appwrite.");
      });
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center">
      <div className="rounded-xl border p-8 text-center">
        <h1 className="text-xl font-semibold">Restaurant OS</h1>
        <p className="mt-4">{status}</p>
      </div>
    </main>
  );
}
