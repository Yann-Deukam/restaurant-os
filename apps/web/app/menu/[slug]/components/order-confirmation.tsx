
"use client";

import { ArrowLeft, CheckCircle2 } from "lucide-react";
import type { CheckoutResult } from "@/lib/cart.types";
import { formatPrice } from "@/lib/cart.utils";

interface Props {
  order: CheckoutResult;
  onClose: () => void;
}

export default function OrderConfirmation({ order, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/50 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirmation-title"
        className="w-full max-w-md bg-white p-6 shadow-2xl"
      >
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-50 text-green-700">
            <CheckCircle2 size={34} />
          </div>

          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">
            Commande enregistrée
          </p>

          <h2
            id="confirmation-title"
            className="mt-2 text-2xl font-semibold"
          >
            Merci pour votre commande !
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-neutral-500">
            Le restaurant a bien reçu votre commande. Conservez votre numéro
            de commande pour le suivi.
          </p>
        </div>

        <div className="my-6 space-y-4 bg-neutral-50 p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-neutral-500">
              Numéro de commande
            </span>
            <span className="font-semibold">{order.orderNumber}</span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-neutral-500">
              Numéro de facture
            </span>
            <span className="font-semibold">{order.invoiceNumber}</span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-neutral-500">Montant</span>
            <span className="font-semibold">
              {formatPrice(order.total, order.currency)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-neutral-500">Paiement</span>
            <span className="text-right text-sm font-medium">
              En attente de confirmation
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-12 w-full items-center justify-center gap-2 bg-neutral-900 px-5 text-sm font-semibold text-white transition hover:bg-neutral-700"
        >
          <ArrowLeft size={16} />
          Retour au menu
        </button>
      </section>
    </div>
  );
}
