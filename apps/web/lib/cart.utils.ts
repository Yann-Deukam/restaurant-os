
import type {
  CartLine,
  SelectedModifierGroup,
} from "./cart.types";

export function formatPrice(
  price: number | string,
  currency = "XAF",
) {
  const safeCurrency = currency.trim().toUpperCase() || "XAF";

  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: safeCurrency,
    maximumFractionDigits: 0,
  }).format(Number(price));
}

export function getCartQuantity(cart: CartLine[]) {
  return cart.reduce((total, line) => total + line.quantity, 0);
}

export function getCartTotal(cart: CartLine[]) {
  return cart.reduce(
    (total, line) => total + line.unitPrice * line.quantity,
    0,
  );
}

export function createCartLineKey(
  itemId: string,
  selectedGroups: SelectedModifierGroup[],
  note: string,
) {
  return JSON.stringify({
    itemId,
    selections: selectedGroups
      .map((group) => ({
        groupId: group.groupId,
        optionIds: group.options.map((option) => option.id).sort(),
      }))
      .sort((a, b) => a.groupId.localeCompare(b.groupId)),
    note,
  });
}

export function getModifierIds(line: CartLine): string[] {
  return line.selectedModifiers.flatMap((group) =>
    group.options.map((option) => option.id),
  );
}
