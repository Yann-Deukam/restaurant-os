
"use client";

import {
  ChevronDown,
  ChevronUp,
  ShoppingBag,
  X,
  Trash2,
} from "lucide-react";
import type { CartLine } from "@/lib/cart.types";
import {
  formatPrice,
  getCartQuantity,
  getCartTotal,
} from "@/lib/cart.utils";
import OrderSummaryItem from "./order-summary-item";

interface Props {
  cart: CartLine[];
  currency: string;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onUpdateQuantity: (key: string, change: number) => void;
  onRemove: (key: string) => void;
  onClear: () => void;
  onCheckout: () => void;
}

export default function CartDrawer({
  cart,
  currency,
  isOpen,
  onOpen,
  onClose,
  onUpdateQuantity,
  onRemove,
  onClear,
  onCheckout,
}: Props) {
  const quantity = getCartQuantity(cart);
  const total = getCartTotal(cart);

  if (quantity === 0) return null;

  return (
    <div className="md:hidden">
      {!isOpen && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-3">
          <button
            type="button"
            onClick={onOpen}
            className="flex min-h-16 w-full items-center justify-between gap-4 bg-neutral-900 px-5 py-3 text-white shadow-2xl"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-white/20">
                <ShoppingBag size={18} />
              </span>

              <span className="min-w-0 text-left">
                <span className="block text-sm font-semibold">
                  Voir ma facture
                </span>
                <span className="mt-0.5 block text-xs text-white/60">
                  {quantity} article{quantity > 1 ? "s" : ""}
                </span>
              </span>
            </span>

            <span className="flex shrink-0 items-center gap-3">
              <span className="text-sm font-semibold tabular-nums">
                {formatPrice(total, currency)}
              </span>
              <ChevronUp size={18} />
            </span>
          </button>
        </div>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-55 flex flex-col justify-end">
          <button
            type="button"
            aria-label="Fermer la facture"
            onClick={onClose}
            className="absolute inset-0 bg-black/50"
          />

          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-title"
            className="relative flex max-h-[88dvh] w-full flex-col bg-white shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                  Récapitulatif
                </p>
                <h2
                  id="cart-drawer-title"
                  className="mt-1 text-lg font-semibold"
                >
                  Ma facture
                </h2>
                <p className="mt-1 text-xs text-neutral-500">
                  {quantity} article{quantity > 1 ? "s" : ""}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClear}
                  aria-label="Vider la facture"
                  className="flex h-10 w-10 items-center justify-center text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={17} />
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fermer"
                  className="flex h-10 w-10 items-center justify-center border border-neutral-200 transition hover:bg-neutral-100"
                >
                  <X size={19} />
                </button>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto overscroll-contain px-5">
              <div className="divide-y divide-neutral-100">
                {cart.map((line) => (
                  <OrderSummaryItem
                    key={line.key}
                    line={line}
                    currency={currency}
                    onUpdateQuantity={onUpdateQuantity}
                    onRemove={onRemove}
                  />
                ))}
              </div>
            </div>

            <footer className="border-t border-neutral-200 bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-neutral-500">Total à payer</p>
                  <p className="mt-1 text-xl font-bold tabular-nums">
                    {formatPrice(total, currency)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="flex items-center gap-1 text-xs text-neutral-500"
                >
                  Continuer mes achats
                  <ChevronDown size={15} />
                </button>
              </div>

              <button
                type="button"
                onClick={onCheckout}
                className="mt-5 flex h-13 w-full items-center justify-between bg-neutral-900 px-5 text-sm font-semibold text-white transition hover:bg-neutral-700"
              >
                <span>Valider ma commande</span>
                <span>{formatPrice(total, currency)}</span>
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
