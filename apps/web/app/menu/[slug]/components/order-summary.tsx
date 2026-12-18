
"use client";

import { FileText, ShoppingBag, Trash2 } from "lucide-react";
import type { CartLine, Restaurant } from "@/lib/cart.types";
import {
  formatPrice,
  getCartQuantity,
  getCartTotal,
} from "@/lib/cart.utils";
import OrderSummaryItem from "./order-summary-item";

interface Props {
  restaurant: Restaurant;
  cart: CartLine[];
  currency: string;
  onUpdateQuantity: (key: string, change: number) => void;
  onRemove: (key: string) => void;
  onClear: () => void;
  onCheckout: () => void;
}

export default function OrderSummary({
  restaurant,
  cart,
  currency,
  onUpdateQuantity,
  onRemove,
  onClear,
  onCheckout,
}: Props) {
  const quantity = getCartQuantity(cart);
  const total = getCartTotal(cart);

  return (
    <aside className="sticky top-0 flex h-dvh flex-col border-l border-neutral-200 bg-white">
      <header className="border-b border-neutral-100 px-6 py-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
              Votre commande
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight">
              La facture
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              {restaurant.name}
            </p>
          </div>

          <div className="flex h-10 w-10 items-center justify-center border border-neutral-200">
            <FileText size={18} strokeWidth={1.6} />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-neutral-100 pt-4">
          <span className="text-xs text-neutral-500">
            Articles sélectionnés
          </span>
          <span className="text-sm font-semibold tabular-nums">
            {quantity}
          </span>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6">
        {cart.length === 0 ? (
          <div className="flex h-full min-h-64 flex-col items-center justify-center text-center">
            <div className="flex h-14 w-14 items-center justify-center border border-neutral-200 text-neutral-400">
              <ShoppingBag size={23} strokeWidth={1.4} />
            </div>

            <h3 className="mt-5 text-sm font-semibold">
              Votre facture est vide
            </h3>

            <p className="mt-2 max-w-55 text-xs leading-relaxed text-neutral-500">
              Ajoutez vos plats préférés depuis notre menu. Votre commande
              apparaîtra ici.
            </p>
          </div>
        ) : (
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
        )}
      </div>

      <footer className="border-t border-neutral-200 bg-white px-6 py-6">
        {cart.length > 0 ? (
          <>
            <button
              type="button"
              onClick={onClear}
              className="mb-5 flex items-center gap-2 text-xs text-neutral-400 transition hover:text-red-600"
            >
              <Trash2 size={13} />
              Vider la facture
            </button>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-500">Sous-total</span>
                <span className="font-medium tabular-nums">
                  {formatPrice(total, currency)}
                </span>
              </div>

              <div className="flex items-end justify-between border-t border-neutral-200 pt-4">
                <div>
                  <p className="text-sm font-semibold">Total à payer</p>
                  <p className="mt-1 text-[11px] text-neutral-400">
                    Taxes incluses selon les tarifs du restaurant
                  </p>
                </div>

                <span className="text-xl font-bold tracking-tight tabular-nums">
                  {formatPrice(total, currency)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="mt-6 flex h-13 w-full items-center justify-between bg-neutral-900 px-5 text-sm font-semibold text-white transition hover:bg-neutral-700"
            >
              <span>Valider ma commande</span>
              <span>{formatPrice(total, currency)}</span>
            </button>

            <p className="mt-3 text-center text-[10px] leading-relaxed text-neutral-400">
              Vérifiez votre sélection avant de confirmer votre commande.
            </p>
          </>
        ) : (
          <div className="py-2 text-center">
            <p className="text-sm font-semibold">Aucun article</p>
            <p className="mt-1 text-xs text-neutral-400">
              Le total apparaîtra ici.
            </p>
          </div>
        )}
      </footer>
    </aside>
  );
}
