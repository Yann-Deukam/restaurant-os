
"use client";

import { useEffect, useState } from "react";

type HealthResponse = {
  status: string;
  database: string;
  connected_at?: string;
};

export default function Home() {
  const [apiStatus, setApiStatus] = useState("Vérification de l’API...");

  useEffect(() => {
    async function checkApi() {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;

        if (!apiUrl) {
          throw new Error("NEXT_PUBLIC_API_URL est introuvable.");
        }

        const response = await fetch(`${apiUrl}/api/v1/health`);

        if (!response.ok) {
          throw new Error(`Erreur HTTP ${response.status}`);
        }

        const data: HealthResponse = await response.json();

        if (data.status !== "ok" || data.database !== "connected") {
          throw new Error("L'API ou la base de données est indisponible.");
        }

        setApiStatus("API connectée : base de données opérationnelle.");
      } catch (error) {
        console.error("Erreur de connexion :", error);
        setApiStatus("Impossible de joindre l’API.");
      }
    }

    checkApi();
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-white">
      <section className="w-full max-w-xl rounded-xl bg-slate-900 p-8 shadow-xl">
        <h1 className="text-3xl font-bold">Restaurant OS</h1>

        <p className="mt-3 text-slate-300">
          Fondation technique de la plateforme.
        </p>

        <p className="mt-6 rounded-md bg-slate-800 p-4">
          {apiStatus}
        </p>
      </section>
    </main>
  );
}
