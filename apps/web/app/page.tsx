"use client";

import { useEffect, useState } from "react";

type HealthResponse = {
  status: string;
};

export default function Home() {
  const [apiStatus, setApiStatus] = useState("Vérification de l’API...");

  useEffect(() => {
    async function checkApi() {
      try {
        const response = await fetch("http://localhost:3001/health");

        if (!response.ok) {
          throw new Error("L’API a répondu avec une erreur.");
        }

        const data: HealthResponse = await response.json();
        setApiStatus(`API connectée : ${data.status}`);
      } catch {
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
        <p className="mt-6 rounded-md bg-slate-800 p-4">{apiStatus}</p>
      </section>
    </main>
  );
}