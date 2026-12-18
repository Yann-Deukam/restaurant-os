
"use client";

import { useEffect, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";

interface MenuQRCodeProps {
  restaurantName: string;
  slug: string;
  organizationName?: string;
}

const accentColors = [
  { name: "Vert forêt", value: "#245442" },
  { name: "Noir élégant", value: "#222222" },
  { name: "Bordeaux", value: "#793C45" },
  { name: "Bleu nuit", value: "#263C59" },
  { name: "Terracotta", value: "#A45D42" },
];

export default function MenuQRCode({
  restaurantName,
  slug,
  organizationName,
}: MenuQRCodeProps) {
  const [publicUrl, setPublicUrl] = useState("");
  const [tableNumber, setTableNumber] = useState("01");
  const [accentColor, setAccentColor] = useState("#245442");
  const [showOrganization, setShowOrganization] = useState(
    Boolean(organizationName),
  );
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

    const downloadLink = document.createElement("a");
    downloadLink.href = canvas.toDataURL("image/png");
    downloadLink.download = `${slug}-qr-code.png`;
    downloadLink.click();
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
    <section className="mb-8 border border-neutral-200 bg-white p-5 sm:p-7">
      <style jsx global>{`
        @page {
          size: A5 portrait;
          margin: 0;
        }

        @media print {
          body * {
            visibility: hidden !important;
          }

          #menu-table-print-card,
          #menu-table-print-card * {
            visibility: visible !important;
          }

          #menu-table-print-card {
            position: fixed !important;
            inset: 0 auto auto 0 !important;
            width: 148mm !important;
            height: 210mm !important;
            min-height: 210mm !important;
            max-height: 210mm !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }

          html,
          body {
            width: 148mm !important;
            height: 210mm !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important;
            background: white !important;
          }
        }
      `}</style>

      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
          Identité de votre carte
        </p>

        <h2 className="mt-2 text-xl font-semibold text-neutral-950">
          Carte QR des tables
        </h2>

        <p className="mt-1 text-sm text-neutral-500">
          Personnalisez votre carte avant de l'imprimer.
        </p>
      </div>

      <div className="mb-7 grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="table-number"
            className="mb-2 block text-sm font-medium text-neutral-700"
          >
            Numéro de table
          </label>

          <input
            id="table-number"
            type="text"
            value={tableNumber}
            onChange={(event) => setTableNumber(event.target.value)}
            maxLength={8}
            placeholder="01"
            className="h-11 w-full border border-neutral-300 bg-white px-3 text-sm text-neutral-900 outline-none transition focus:border-neutral-900"
          />
        </div>

        <div>
          <label
            htmlFor="accent-color"
            className="mb-2 block text-sm font-medium text-neutral-700"
          >
            Couleur principale
          </label>

          <select
            id="accent-color"
            value={accentColor}
            onChange={(event) => setAccentColor(event.target.value)}
            className="h-11 w-full border border-neutral-300 bg-white px-3 text-sm text-neutral-900 outline-none focus:border-neutral-900"
          >
            {accentColors.map((color) => (
              <option key={color.value} value={color.value}>
                {color.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {organizationName && (
        <label className="mb-7 flex cursor-pointer items-center gap-3 text-sm text-neutral-700">
          <input
            type="checkbox"
            checked={showOrganization}
            onChange={(event) => setShowOrganization(event.target.checked)}
            className="h-4 w-4 accent-neutral-900"
          />
          Afficher le nom de l'organisation
        </label>
      )}

      {/* CARTE IMPRIMABLE */}
      <div className="flex justify-center overflow-hidden bg-[#F0EFEC] p-3 sm:p-6">
        <article
          id="menu-table-print-card"
          className="relative flex aspect-[148/210] w-full max-w-[420px] flex-col overflow-hidden bg-[#F8F6F0] px-[4%] py-[3%] text-[#20231F] shadow-lg"
          style={
            {
              "--card-accent": accentColor,
            } as React.CSSProperties
          }
        >
          {/* En-tête */}
          <header className="flex items-start justify-between gap-3 border-b border-[#DCD9D0] pb-3">
            <div className="min-w-0 flex-1 pt-1">
              <p
                className="mb-2 text-[9px] font-semibold uppercase tracking-[0.28em]"
                style={{ color: accentColor }}
              >
                Bienvenue chez
              </p>

              <h1 className="break-words text-[clamp(18px,3.8vw,27px)] font-bold uppercase leading-[1.05] tracking-[-0.04em]">
                {restaurantName}
              </h1>
            </div>

            <div
              className="flex h-[66px] w-[66px] shrink-0 flex-col items-center justify-center border-2"
              style={{
                borderColor: accentColor,
                color: accentColor,
              }}
            >
              <span className="text-[9px] font-semibold uppercase tracking-[0.16em]">
                Table
              </span>

              <span className="mt-0.5 text-[30px] font-bold leading-none">
                {tableNumber || "—"}
              </span>
            </div>
          </header>

          {/* Zone centrale */}
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center py-3">
            <p
              className="mb-5 text-center text-[10px] font-semibold uppercase tracking-[0.2em]"
              style={{ color: accentColor }}
            >
              Notre menu
            </p>

            <div className="flex items-center justify-center border border-[#DEDCD4] bg-white p-4">
              {publicUrl && (
               <QRCodeCanvas
                  id="restaurant-menu-qr"
                  value={publicUrl}
                  size={170}
                  level="H"
                  marginSize={3}
                  bgColor="#FFFFFF"
                  fgColor="#17211D"
                />
              )}
            </div>

            <h2 className="mt-7 text-center text-[clamp(18px,4vw,25px)] font-semibold leading-tight tracking-[-0.025em]">
              Découvrez notre carte
            </h2>

            <p className="mt-3 max-w-[250px] text-center text-[12px] leading-relaxed text-[#77776F]">
              Scannez ce QR code avec votre téléphone et laissez-vous tenter.
            </p>
          </div>

          {/* Signature */}
          <footer
            className="flex items-end justify-between gap-3 border-t border-[#DCD9D0] pt-4"
          >
            <div>
              <p
                className="text-[9px] font-semibold uppercase tracking-[0.18em]"
                style={{ color: accentColor }}
              >
                Bon appétit
              </p>

              <p className="mt-1 text-[9px] text-[#85847C]">
                Nous sommes heureux de vous accueillir.
              </p>
            </div>

            {showOrganization && organizationName && (
              <p className="max-w-[45%] text-right text-[9px] font-medium uppercase tracking-[0.1em] text-[#85847C]">
                {organizationName}
              </p>
            )}
          </footer>
        </article>
      </div>

      {/* Actions */}
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handlePrint}
          disabled={!publicUrl}
          className="inline-flex h-11 items-center justify-center bg-neutral-950 px-5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:opacity-50"
        >
          Imprimer la carte A5
        </button>

        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex h-11 items-center justify-center border border-neutral-300 px-5 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
        >
          Télécharger le QR PNG
        </button>

        <button
          type="button"
          onClick={handleCopyUrl}
          className="inline-flex h-11 items-center justify-center border border-neutral-300 px-5 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
        >
          Copier le lien
        </button>
      </div>

      {copyFeedback && (
        <p className="mt-3 text-sm text-neutral-600">{copyFeedback}</p>
      )}

      {publicUrl && (
        <p className="mt-4 break-all text-xs text-neutral-400">
          {publicUrl}
        </p>
      )}
    </section>
  );
}
