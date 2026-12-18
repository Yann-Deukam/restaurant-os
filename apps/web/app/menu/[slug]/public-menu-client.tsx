
"use client";

import { useMemo, useState } from "react";
import type {
  CartLine,
  CheckoutApiResponse,
  CheckoutResult,
  MenuCategory,
  MenuItem,
  ModifierGroup,
  PaymentMethod,
  Restaurant,
  SelectedModifierGroup,
} from "@/lib/cart.types";

import {
  createCartLineKey,
  getCartQuantity,
  getCartTotal,
} from "@/lib/cart.utils";

import MenuHeader from "./components/menu-header";
import MenuCategories from "./components/menu-categories";
import MenuItemList from "./components/menu-item-list";
import MenuItemCustomization from "./components/menu-item-customization";
import OrderSummary from "./components/order-summary";
import CartDrawer from "./components/cart-drawer";
import CheckoutDialog from "./components/checkout-dialog";
import OrderConfirmation from "./components/order-confirmation";

interface Props {
  restaurant: Restaurant;
  categories: MenuCategory[];
  items: MenuItem[];
}

export default function PublicMenuClient({
  restaurant,
  categories,
  items,
}: Props) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);

  // Personnalisation
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [selectedModifiers, setSelectedModifiers] = useState<
    Record<string, string[]>
  >({});
  const [itemNote, setItemNote] = useState("");
  const [itemQuantity, setItemQuantity] = useState(1);
  const [customizationError, setCustomizationError] = useState("");

  // Paiement
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("cash");
  const [orderNotes, setOrderNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [orderConfirmation, setOrderConfirmation] =
    useState<CheckoutResult | null>(null);

  const currency =
    restaurant.default_currency ||
    items.find((item) => item.currency)?.currency ||
    "XAF";

  const totalQuantity = getCartQuantity(cart);
  const totalPrice = getCartTotal(cart);

  const customizationTotal = useMemo(() => {
    if (!selectedItem) return 0;

    const basePrice = Number(selectedItem.price);

    const supplements = selectedItem.modifier_groups.reduce(
      (total, group) => {
        const selectedIds = selectedModifiers[group.id] ?? [];

        const optionsTotal = group.options
          .filter((option) => selectedIds.includes(option.id))
          .reduce(
            (sum, option) => sum + Number(option.price_adjustment),
            0,
          );

        return total + optionsTotal;
      },
      0,
    );

    return basePrice + supplements;
  }, [selectedItem, selectedModifiers]);

  // ----------------------------------------
  // Personnalisation des plats
  // ----------------------------------------

  function openCustomization(item: MenuItem) {
    setSelectedItem(item);
    setSelectedModifiers({});
    setItemNote("");
    setItemQuantity(1);
    setCustomizationError("");
  }

  function closeCustomization() {
    setSelectedItem(null);
    setSelectedModifiers({});
    setItemNote("");
    setItemQuantity(1);
    setCustomizationError("");
  }

  function toggleModifier(group: ModifierGroup, optionId: string) {
    setCustomizationError("");

    setSelectedModifiers((current) => {
      const currentSelection = current[group.id] ?? [];

      if (group.selection_type === "single") {
        return {
          ...current,
          [group.id]:
            currentSelection[0] === optionId ? [] : [optionId],
        };
      }

      const alreadySelected = currentSelection.includes(optionId);

      if (alreadySelected) {
        return {
          ...current,
          [group.id]: currentSelection.filter((id) => id !== optionId),
        };
      }

      if (
        group.max_selections !== null &&
        currentSelection.length >= group.max_selections
      ) {
        return current;
      }

      return {
        ...current,
        [group.id]: [...currentSelection, optionId],
      };
    });
  }

  function addCustomizedItem() {
    if (!selectedItem) return;

    for (const group of selectedItem.modifier_groups) {
      const selectionCount = (selectedModifiers[group.id] ?? []).length;

      const minimum = group.is_required
        ? Math.max(1, group.min_selections)
        : group.min_selections;

      if (selectionCount < minimum) {
        setCustomizationError(
          `Veuillez sélectionner au moins ${minimum} option(s) dans « ${group.name} ».`,
        );
        return;
      }

      if (
        group.max_selections !== null &&
        selectionCount > group.max_selections
      ) {
        setCustomizationError(
          `Vous pouvez sélectionner au maximum ${group.max_selections} option(s) dans « ${group.name} ».`,
        );
        return;
      }
    }

    const selectedGroups: SelectedModifierGroup[] =
      selectedItem.modifier_groups
        .map((group) => {
          const selectedIds = selectedModifiers[group.id] ?? [];

          const options = group.options
            .filter((option) => selectedIds.includes(option.id))
            .map((option) => ({
              id: option.id,
              name: option.name,
              unitPrice: Number(option.price_adjustment),
            }));

          return {
            groupId: group.id,
            groupName: group.name,
            options,
          };
        })
        .filter((group) => group.options.length > 0);

    const unitPrice =
      Number(selectedItem.price) +
      selectedGroups.reduce(
        (total, group) =>
          total +
          group.options.reduce(
            (sum, option) => sum + option.unitPrice,
            0,
          ),
        0,
      );

    const note = itemNote.trim();

    const key = createCartLineKey(
      selectedItem.id,
      selectedGroups,
      note,
    );

    setCart((current) => {
      const existingLine = current.find((line) => line.key === key);

      if (existingLine) {
        return current.map((line) =>
          line.key === key
            ? { ...line, quantity: line.quantity + itemQuantity }
            : line,
        );
      }

      return [
        ...current,
        {
          key,
          item: selectedItem,
          quantity: itemQuantity,
          selectedModifiers: selectedGroups,
          note,
          unitPrice,
        },
      ];
    });

    closeCustomization();
  }

  // ----------------------------------------
  // Gestion de la facture
  // ----------------------------------------

  function updateQuantity(key: string, change: number) {
    setCart((current) =>
      current
        .map((line) =>
          line.key === key
            ? {
                ...line,
                quantity: Math.min(99, line.quantity + change),
              }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
  }

  function removeCartLine(key: string) {
    setCart((current) => current.filter((line) => line.key !== key));
  }

  function clearCart() {
    setCart([]);
  }

  // ----------------------------------------
  // Paiement et création de commande
  // ----------------------------------------

  function openCheckout() {
    if (cart.length === 0) return;

    setCheckoutError("");
    setIsCartDrawerOpen(false);
    setIsCheckoutOpen(true);
  }

  function closeCheckout() {
    if (isSubmitting) return;

    setIsCheckoutOpen(false);
    setCheckoutError("");
  }

  async function submitOrder() {
    if (isSubmitting || cart.length === 0) return;

    setIsSubmitting(true);
    setCheckoutError("");

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;

      if (!apiUrl) {
        throw new Error("L'adresse de l'API n'est pas configurée.");
      }

      const payload = {
        paymentMethod,
        ...(orderNotes.trim()
          ? { notes: orderNotes.trim() }
          : {}),
        items: cart.map((line) => ({
          menuItemId: line.item.id,
          quantity: line.quantity,
          modifierIds: line.selectedModifiers.flatMap((group) =>
            group.options.map((option) => option.id),
          ),
          ...(line.note
            ? { specialInstructions: line.note }
            : {}),
        })),
      };

      const response = await fetch(
        `${apiUrl}/api/v1/orders/public/${encodeURIComponent(restaurant.slug)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      const result =
        (await response.json()) as CheckoutApiResponse;

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message ||
            "Impossible de créer votre commande. Veuillez réessayer.",
        );
      }

      setOrderConfirmation(result.data);
      setIsCheckoutOpen(false);
      setCart([]);
      setIsCartDrawerOpen(false);
      setOrderNotes("");
    } catch (error) {
      setCheckoutError(
        error instanceof Error
          ? error.message
          : "Une erreur inattendue est survenue.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function resetAfterConfirmation() {
    setOrderConfirmation(null);
    setPaymentMethod("cash");
    setCheckoutError("");
  }

  // ----------------------------------------
  // Interface
  // ----------------------------------------

  return (
    <main className="min-h-dvh bg-[#FAF9F6] text-[#22221F]">
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Colonne gauche : menu */}
        <div className="min-w-0">
          <MenuHeader restaurant={restaurant} />

          <MenuCategories
            categories={categories}
            activeCategory={activeCategory}
            onSelect={setActiveCategory}
          />

          <MenuItemList
            categories={categories}
            items={items}
            activeCategory={activeCategory}
            currency={currency}
            onSelectItem={openCustomization}
          />
        </div>

        {/* Colonne droite : facture desktop */}
        <div className="hidden lg:block">
          <OrderSummary
            restaurant={restaurant}
            cart={cart}
            currency={currency}
            onUpdateQuantity={updateQuantity}
            onRemove={removeCartLine}
            onClear={clearCart}
            onCheckout={openCheckout}
          />
        </div>
      </div>

      {/* Facture mobile et tablette */}
      <CartDrawer
        cart={cart}
        currency={currency}
        isOpen={isCartDrawerOpen}
        onOpen={() => setIsCartDrawerOpen(true)}
        onClose={() => setIsCartDrawerOpen(false)}
        onUpdateQuantity={updateQuantity}
        onRemove={removeCartLine}
        onClear={clearCart}
        onCheckout={openCheckout}
      />

      {/* Personnalisation d'un plat */}
      {selectedItem && (
        <MenuItemCustomization
          item={selectedItem}
          currency={currency}
          selectedModifiers={selectedModifiers}
          itemNote={itemNote}
          itemQuantity={itemQuantity}
          total={customizationTotal}
          error={customizationError}
          onToggleModifier={toggleModifier}
          onNoteChange={setItemNote}
          onQuantityChange={setItemQuantity}
          onClose={closeCustomization}
          onAdd={addCustomizedItem}
        />
      )}

      {/* Paiement */}
      {isCheckoutOpen && (
        <CheckoutDialog
          restaurant={restaurant}
          cart={cart}
          currency={currency}
          paymentMethod={paymentMethod}
          orderNotes={orderNotes}
          isSubmitting={isSubmitting}
          error={checkoutError}
          onPaymentMethodChange={setPaymentMethod}
          onOrderNotesChange={setOrderNotes}
          onClose={closeCheckout}
          onSubmit={submitOrder}
        />
      )}

      {/* Confirmation */}
      {orderConfirmation && (
        <OrderConfirmation
          order={orderConfirmation}
          onClose={resetAfterConfirmation}
        />
      )}
    </main>
  );
}
