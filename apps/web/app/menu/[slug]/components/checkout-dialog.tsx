
"use client";

import { LoaderCircle, X } from "lucide-react";
import type { CartLine, PaymentMethod, Restaurant } from "@/lib/cart.types";
import { formatPrice, getCartTotal } from "@/lib/cart.utils";

const PAYMENT_OPTIONS: {
  value: PaymentMethod;
  label: string;
  description: string;
}[] = [
  {
    value: "cash",
    label: "Espèces",
    description: "Payer à la réception",
  },
  {
    value: "mtn_momo",
    label: "MTN Mobile Money",
    description: "Paiement via MTN MoMo",
  },
  {
    value: "orange_money",
    label: "Orange Money",
    description: "Paiement via Orange Money",
  },
  {
    value: "card",
    label: "Carte bancaire",
    description: "Paiement par carte",
  },
];

interface Props {
  restaurant: Restaurant;
  cart: CartLine[];
  currency: string;
  paymentMethod: PaymentMethod;
  orderNotes: string;
  isSubmitting: boolean;
  error: string;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  onOrderNotesChange: (notes: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export default function CheckoutDialog({
  restaurant,
  cart,
  currency,
  paymentMethod,
  orderNotes,
  isSubmitting,
  error,
  onPaymentMethodChange,
  onOrderNotesChange,
  onClose,
  onSubmit,
}: Props) {
  const total = getCartTotal(cart);

  return (
    <div
      className="fixed inset-0 z-60 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
          <div>
            <p className="text-xs text-neutral-500">{restaurant.name}</p>
            <h2 id="checkout-title" className="text-lg font-semibold">
              Finaliser ma commande
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Fermer"
            className="p-2 transition hover:bg-neutral-100 disabled:opacity-40"
          >
            <X size={19} />
          </button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          <section>
            <h3 className="mb-3 text-sm font-semibold">Récapitulatif</h3>

            <div className="space-y-3">
              {cart.map((line) => (
                <div
                  key={line.key}
                  className="flex justify-between gap-4 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium">
                      {line.quantity} × {line.item.name}
                    </p>

                    {line.selectedModifiers.map((group) => (
                      <p
                        key={group.groupId}
                        className="mt-1 text-xs text-neutral-500"
                      >
                        {group.options
                          .map((option) => option.name)
                          .join(", ")}
                      </p>
                    ))}

                    {line.note && (
                      <p className="mt-1 text-xs italic text-neutral-400">
                        Note : {line.note}
                      </p>
                    )}
                  </div>

                  <span className="shrink-0 font-medium tabular-nums">
                    {formatPrice(line.unitPrice * line.quantity, currency)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex justify-between border-t border-neutral-200 pt-4">
              <span className="font-semibold">Total à payer</span>
              <span className="text-lg font-bold tabular-nums">
                {formatPrice(total, currency)}
              </span>
            </div>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-semibold">Moyen de paiement</h3>

            <div className="space-y-2">
              {PAYMENT_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-center gap-3 border p-3 transition ${
                    paymentMethod === option.value
                      ? "border-neutral-900 bg-neutral-50"
                      : "border-neutral-200 hover:border-neutral-400"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value={option.value}
                    checked={paymentMethod === option.value}
                    onChange={() => onPaymentMethodChange(option.value)}
                    className="h-4 w-4 accent-neutral-900"
                  />

                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">
                      {option.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-neutral-500">
                      {option.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>

            {paymentMethod !== "cash" && (
              <p className="mt-3 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
                Votre commande sera enregistrée avec un paiement en attente.
                Le choix de ce moyen de paiement ne déclenche pas encore une
                transaction automatique.
              </p>
            )}
          </section>

          <section>
            <label
              htmlFor="order-notes"
              className="mb-2 block text-sm font-semibold"
            >
              Note pour le restaurant
              <span className="ml-2 font-normal text-neutral-400">
                (facultatif)
              </span>
            </label>

            <textarea
              id="order-notes"
              value={orderNotes}
              onChange={(event) => onOrderNotesChange(event.target.value)}
              placeholder="Une précision concernant votre commande..."
              rows={3}
              maxLength={1000}
              className="w-full resize-none border border-neutral-200 px-3 py-3 text-sm outline-none transition placeholder:text-neutral-400 focus:border-neutral-900"
            />
          </section>

          {error && (
            <p
              role="alert"
              className="border border-red-100 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}
        </div>

        <footer className="border-t border-neutral-100 bg-white p-5">
          <button
            type="button"
            onClick={onSubmit}
            disabled={isSubmitting || cart.length === 0}
            className="flex h-12 w-full items-center justify-center gap-2 bg-neutral-900 px-5 text-sm font-semibold text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                Enregistrement...
              </>
            ) : (
              <>
                Confirmer la commande · {formatPrice(total, currency)}
              </>
            )}
          </button>

          <p className="mt-3 text-center text-xs text-neutral-400">
            Le paiement reste en attente de confirmation par le restaurant.
          </p>
        </footer>
      </section>
    </div>
  );
}
