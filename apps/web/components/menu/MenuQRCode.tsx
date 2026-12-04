
"use client";

import { useEffect, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";

interface MenuQRCodeProps {
  restaurantName: string;
  organizationName?: string;
  slug: string;
}

export default function MenuQRCode({
  restaurantName,
  organizationName,
  slug,
}: MenuQRCodeProps) {
  const [publicUrl, setPublicUrl] = useState("");
  const [tableNumber, setTableNumber] = useState("01");
  const [showOrganization, setShowOrganization] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState("");

  useEffect(() => {
    setPublicUrl(
      `${window.location.origin}/menu/${encodeURIComponent(slug)}`,
    );
  }, [slug]);

  function handleDownload() {
    const canvas = document.getElementById(
      "restaurant-menu-qr",
    ) as HTMLCanvasElement | null;

    if (!canvas) return;

    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${slug}-qr-code.png`;
    link.click();
  }

  async function handleCopyUrl() {
    if (!publicUrl) return;

    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopyFeedback("Lien copié !");
    } catch {
      setCopyFeedback("Impossible de copier le lien.");
    }
  }

  function handlePrint() {
    window.print();
  }

  return (
    <section className="mb-6 border border-neutral-200 bg-white p-5 sm:p-6">
      <style>{`
        @page {
          size: A5 portrait;
          margin: 0;
        }

        @media print {
          html, body {
            width: 148mm !important;
            height: 210mm !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            overflow: hidden !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          body * {
            visibility: hidden !important;
          }

          #menu-table-print-card,
          #menu-table-print-card * {
            visibility: visible !important;
          }

          #menu-table-print-card {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 148mm !important;
            height: 210mm !important;
            margin: 0 !important;
            padding: 12mm !important;
            box-sizing: border-box !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            display: flex !important;
          }

          .menu-print-controls {
            display: none !important;
          }
        }
      `}</style>

      {/* EN-TÊTE DE LA SECTION */}
      <div className="mb-5">
        <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
          Menu numérique
        </p>

        <h2 className="mt-1 text-base font-semibold tracking-tight">
          QR code et fiches de table
        </h2>

        <p className="mt-1 text-sm text-neutral-500">
          Préparez des fiches personnalisées pour les tables de votre
          restaurant.
        </p>
      </div>

      {/* PARAMÈTRES DE LA FICHE */}
      <div className="menu-print-controls mb-5 grid gap-4 border border-neutral-200 bg-neutral-50 p-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="table-number"
            className="mb-2 block text-xs font-medium text-neutral-700"
          >
            Numéro de table
          </label>

          <input
            id="table-number"
            type="text"
            inputMode="numeric"
            value={tableNumber}
            onChange={(event) =>
              setTableNumber(event.target.value.slice(0, 4))
            }
            placeholder="Ex. : 01"
            className="w-full border border-neutral-200 bg-white px-3 py-3 text-sm outline-none focus:border-neutral-500"
          />
        </div>

        <div className="flex items-end">
          <label className="flex cursor-pointer items-center gap-3 pb-3 text-sm text-neutral-700">
            <input
              type="checkbox"
              checked={showOrganization}
              onChange={(event) =>
                setShowOrganization(event.target.checked)
              }
              disabled={!organizationName}
              className="h-4 w-4 accent-black"
            />
            Afficher l'organisation
          </label>
        </div>
      </div>

      {/* APERÇU DE LA FICHE IMPRIMABLE */}
      <div className="mb-5 flex justify-center overflow-x-auto bg-neutral-100 p-4 sm:p-6">
        <div
          id="menu-table-print-card"
          className="flex min-h-120 w-full max-w-85 flex-col border border-neutral-200 bg-white p-6 shadow-sm sm:min-h-120"
        >
          {/* NOM DU RESTAURANT ET TABLE */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 pt-1">
              <h3 className="wrap-break-word text-2xl font-bold uppercase leading-tight tracking-tight text-neutral-950 sm:text-3xl">
                {restaurantName}
              </h3>
            </div>

            <div className="flex min-w-19 shrink-0 flex-col items-center justify-center border-2 border-neutral-950 px-3 py-2">
              <span className="text-[9px] font-semibold uppercase tracking-widest text-neutral-500">
                Table
              </span>

              <span className="mt-0.5 text-3xl font-bold tabular-nums leading-none text-neutral-950">
                {tableNumber || "—"}
              </span>
            </div>
          </div>

          <div className="mt-5 h-px w-full bg-neutral-200" />

          {/* QR CODE CENTRÉ */}
          <div className="flex flex-1 flex-col items-center justify-center py-7">
            <div className="border border-neutral-200 p-3">
              {publicUrl ? (
                <QRCodeCanvas
                  id="restaurant-menu-qr"
                  value={publicUrl}
                  size={190}
                  level="H"
                  marginSize={4}
                  bgColor="#FFFFFF"
                  fgColor="#171717"
                />
              ) : (
                <div className="h-47.5 w-47.5 animate-pulse bg-neutral-100" />
              )}
            </div>

            {/* INVITATION */}
            <div className="mt-7 text-center">
              <h4 className="text-lg font-bold tracking-tight text-neutral-950">
                Découvrez notre menu
              </h4>

              <p className="mt-2 text-xs leading-5 text-neutral-500">
                Scannez ce QR code avec votre téléphone
              </p>
            </div>
          </div>

          {/* ORGANISATION EN BAS DE PAGE */}
          <div className="mt-auto border-t border-neutral-200 pt-4">
            {showOrganization && organizationName ? (
              <p className="text-center text-[10px] font-medium tracking-wide text-neutral-400">
                {organizationName}
              </p>
            ) : (
              <div className="h-3" />
            )}
          </div>
        </div>
      </div>

      {/* ACTIONS */}
      <div className="menu-print-controls flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handlePrint}
          disabled={!publicUrl}
          className="inline-flex items-center gap-2 bg-neutral-950 px-4 py-3 text-xs font-medium text-white transition hover:bg-neutral-800 disabled:opacity-40"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="6 9 6 2 18 2 18 9" />
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
            <rect x="6" y="14" width="12" height="8" />
          </svg>
          Imprimer la fiche A5
        </button>

        <button
          type="button"
          onClick={handleDownload}
          disabled={!publicUrl}
          className="border border-neutral-200 bg-white px-4 py-3 text-xs font-medium text-neutral-800 transition hover:bg-neutral-50 disabled:opacity-40"
        >
          Télécharger le QR code
        </button>

        <button
          type="button"
          onClick={handleCopyUrl}
          disabled={!publicUrl}
          className="border border-neutral-200 bg-white px-4 py-3 text-xs font-medium text-neutral-800 transition hover:bg-neutral-50 disabled:opacity-40"
        >
          Copier le lien
        </button>
      </div>

      {copyFeedback && (
        <p
          role="status"
          className={`menu-print-controls mt-2 text-xs ${
            copyFeedback === "Lien copié !"
              ? "text-green-700"
              : "text-red-600"
          }`}
        >
          {copyFeedback}
        </p>
      )}
    </section>
  );
}
