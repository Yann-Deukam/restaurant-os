
"use client";

import { useState } from "react";
import { apiRequest } from "@/lib/api/client";

const RESTAURANT_ID = "6f9c90c4-41a4-48d3-a5d9-4ae1549bc6b9";

interface Location {
  id: string;
  name: string;
  code: string;
  city: string | null;
  is_active: boolean;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export default function TestLocationsPage() {
  const [location, setLocation] = useState<Location | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function testLocation() {
    setLoading(true);
    setMessage("");

    try {
      const result = await apiRequest<ApiResponse<Location[]>>(
        `/locations/restaurants/${RESTAURANT_ID}`,
      );

      const existing = result.data.find(
        (item) => item.code === "SAL-01",
      );

      if (existing) {
        setLocation(existing);
        setMessage("Cette location existe déjà. Elle a été récupérée.");
        return;
      }

      const created = await apiRequest<ApiResponse<Location>>(
        `/locations/restaurants/${RESTAURANT_ID}`,
        {
          method: "POST",
          body: JSON.stringify({
            name: "Salle principale",
            code: "SAL-01",
            city: "Douala",
            countryCode: "CM",
            timezone: "Africa/Douala",
          }),
        },
      );

      setLocation(created.data);
      setMessage("Location créée avec succès !");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Une erreur est survenue.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-white p-8 text-black">
      <div className="mx-auto max-w-xl">
        <h1 className="text-2xl font-semibold">
          Test des locations
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Restaurant : Le jardin
        </p>

        <button
          onClick={testLocation}
          disabled={loading}
          className="mt-6 bg-black px-5 py-3 text-white disabled:opacity-50"
        >
          {loading ? "Test en cours..." : "Tester la création"}
        </button>

        {message && (
          <p className="mt-5 text-sm">{message}</p>
        )}

        {location && (
          <div className="mt-6 border border-gray-200 p-5">
            <h2 className="font-semibold">{location.name}</h2>
            <p className="mt-2 text-sm">Code : {location.code}</p>
            <p className="text-sm">
              ID : {location.id}
            </p>
            <p className="text-sm">
              Statut : {location.is_active ? "Active" : "Inactive"}
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
