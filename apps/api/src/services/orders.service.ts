
import { pool } from "../config/database.js";
import type { PoolClient } from "pg";

export type PaymentMethod =
  | "cash"
  | "mtn_momo"
  | "orange_money"
  | "card";

export interface CreateTakeawayOrderInput {
  paymentMethod: PaymentMethod;
  notes?: string | undefined;
  items: {
    menuItemId: string;
    quantity: number;
    modifierIds: string[];
    specialInstructions?: string | undefined;
  }[];
}

interface RestaurantRow {
  id: string;
  name: string;
  currency: string;
}

interface MenuItemRow {
  id: string;
  name: string;
  price: string;
  currency: string;
}

interface ModifierGroupRow {
  item_id: string;
  group_id: string;
  group_name: string;
  selection_type: "single" | "multiple";
  min_selections: number;
  max_selections: number | null;
  is_required: boolean;
}

interface ModifierRow {
  id: string;
  group_id: string;
  name: string;
  price_adjustment: string;
}

interface SequenceRow {
  current_value: string;
  prefix: string;
  padding_length: number;
}

export class OrderError extends Error {
  constructor(
    message: string,
    public statusCode = 400,
  ) {
    super(message);
    this.name = "OrderError";
  }
}

async function nextDocumentNumber(
  client: PoolClient,
  restaurantId: string,
  locationId: string,
  documentType: "order" | "invoice",
  prefix: string,
): Promise<{ value: string; display: string }> {
  await client.query(
    `
      INSERT INTO document_sequences (
        restaurant_id,
        location_id,
        document_type,
        prefix,
        padding_length,
        reset_period
      )
      VALUES ($1, $2, $3, $4, 6, 'never')
      ON CONFLICT (restaurant_id, location_id, document_type)
      DO NOTHING
    `,
    [restaurantId, locationId, documentType, prefix],
  );

  const result = await client.query<SequenceRow>(
    `
      SELECT current_value::text, prefix, padding_length
      FROM document_sequences
      WHERE restaurant_id = $1
        AND location_id = $2
        AND document_type = $3
      FOR UPDATE
    `,
    [restaurantId, locationId, documentType],
  );

  const sequence = result.rows[0];

  if (!sequence) {
    throw new Error("Impossible de récupérer la séquence du document.");
  }

  const nextValue = BigInt(sequence.current_value) + 1n;

  await client.query(
    `
      UPDATE document_sequences
      SET
        current_value = $4,
        updated_at = NOW()
      WHERE restaurant_id = $1
        AND location_id = $2
        AND document_type = $3
    `,
    [
      restaurantId,
      locationId,
      documentType,
      nextValue.toString(),
    ],
  );

  const value = nextValue.toString();

  return {
    value,
    display: `${sequence.prefix}${value.padStart(
      sequence.padding_length,
      "0",
    )}`,
  };
}

export async function createPublicTakeawayOrder(
  slug: string,
  input: CreateTakeawayOrderInput,
) {
  if (!input.items.length) {
    throw new OrderError("Votre panier est vide.");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Vérifier le restaurant et son menu public.
    const restaurantResult = await client.query<RestaurantRow>(
      `
        SELECT
          r.id,
          r.name,
          r.default_currency AS currency
        FROM restaurants r
        INNER JOIN restaurant_menus rm
          ON rm.restaurant_id = r.id
        WHERE r.slug = $1
          AND r.status = 'active'
          AND rm.is_published = TRUE
        FOR SHARE OF r
      `,
      [slug],
    );

    const restaurant = restaurantResult.rows[0];

    if (!restaurant) {
      throw new OrderError("Ce restaurant n'est pas disponible.", 404);
    }

    // 2. Résoudre l'unique établissement actif.
    const locationResult = await client.query<{ id: string }>(
      `
        SELECT id
        FROM locations
        WHERE restaurant_id = $1
          AND is_active = TRUE
        ORDER BY created_at ASC
        LIMIT 2
        FOR SHARE
      `,
      [restaurant.id],
    );

    if (locationResult.rows.length !== 1) {
      throw new OrderError(
        "Le restaurant doit avoir exactement un établissement actif pour recevoir les commandes en ligne.",
        409,
      );
    }

    const location = locationResult.rows[0];

if (!location) {
  throw new OrderError(
    "Aucun établissement actif n'est configuré pour ce restaurant.",
    409,
  );
}

const locationId = location.id;

    // 3. Vérifier le type de commande et le moyen de paiement.
    const orderTypeResult = await client.query(
      `
        SELECT code
        FROM order_types
        WHERE code = 'takeaway'
          AND is_active = TRUE
      `,
    );

    if (!orderTypeResult.rows.length) {
      throw new OrderError("La vente à emporter n'est pas activée.", 409);
    }

    const paymentMethodResult = await client.query(
      `
        SELECT code
        FROM payment_methods
        WHERE code = $1
          AND is_active = TRUE
      `,
      [input.paymentMethod],
    );

    if (!paymentMethodResult.rows.length) {
      throw new OrderError("Ce moyen de paiement n'est pas disponible.");
    }

    // 4. Vérifier les plats directement dans PostgreSQL.
    const menuItemIds = [...new Set(input.items.map(
      (item) => item.menuItemId,
    ))];

    const menuItemsResult = await client.query<MenuItemRow>(
      `
        SELECT
          item.id,
          item.name,
          item.price::text,
          item.currency
        FROM menu_items item
        INNER JOIN menu_categories category
          ON category.id = item.category_id
          AND category.restaurant_id = item.restaurant_id
          AND category.is_active = TRUE
        WHERE item.restaurant_id = $1
          AND item.id = ANY($2::uuid[])
          AND item.is_active = TRUE
          AND item.is_available = TRUE
        FOR SHARE OF item
      `,
      [restaurant.id, menuItemIds],
    );

    const menuItems = new Map(
      menuItemsResult.rows.map((item) => [item.id, item]),
    );

    if (menuItems.size !== menuItemIds.length) {
      throw new OrderError(
        "Un ou plusieurs plats ne sont plus disponibles. Actualisez votre panier.",
        409,
      );
    }

    // 5. Charger les groupes de suppléments associés aux plats.
    const groupsResult = await client.query<ModifierGroupRow>(
      `
        SELECT
          item_modifier_group.menu_item_id AS item_id,
          modifier_group.id AS group_id,
          modifier_group.name AS group_name,
          modifier_group.selection_type,
          modifier_group.min_selections,
          modifier_group.max_selections,
          modifier_group.is_required
        FROM menu_item_modifier_groups item_modifier_group
        INNER JOIN modifier_groups modifier_group
          ON modifier_group.id = item_modifier_group.modifier_group_id
          AND modifier_group.restaurant_id = item_modifier_group.restaurant_id
          AND modifier_group.is_active = TRUE
        WHERE item_modifier_group.restaurant_id = $1
          AND item_modifier_group.menu_item_id = ANY($2::uuid[])
      `,
      [restaurant.id, menuItemIds],
    );

    const groupsByItem = new Map<string, ModifierGroupRow[]>();

    for (const group of groupsResult.rows) {
      const groups = groupsByItem.get(group.item_id) ?? [];
      groups.push(group);
      groupsByItem.set(group.item_id, groups);
    }

    // 6. Charger les options sélectionnées.
    const allModifierIds = input.items.flatMap(
      (item) => item.modifierIds,
    );

    if (new Set(allModifierIds).size !== allModifierIds.length) {
      // Les mêmes options peuvent apparaître sur des lignes différentes.
      // On vérifie les doublons ligne par ligne plus bas.
    }

    const uniqueModifierIds = [...new Set(allModifierIds)];

    const modifiersResult = uniqueModifierIds.length
      ? await client.query<ModifierRow>(
          `
            SELECT
              id,
              group_id,
              name,
              price_adjustment::text
            FROM modifiers
            WHERE restaurant_id = $1
              AND id = ANY($2::uuid[])
              AND is_available = TRUE
            FOR SHARE
          `,
          [restaurant.id, uniqueModifierIds],
        )
      : { rows: [] as ModifierRow[] };

    const modifiersById = new Map(
      modifiersResult.rows.map((modifier) => [
        modifier.id,
        modifier,
      ]),
    );

    if (modifiersById.size !== uniqueModifierIds.length) {
      throw new OrderError(
        "Un ou plusieurs suppléments ne sont plus disponibles.",
        409,
      );
    }

    // 7. Valider les sélections et recalculer les prix.
    let subtotal = 0n;

    const validatedItems = input.items.map((cartItem) => {
      if (
        !Number.isInteger(cartItem.quantity) ||
        cartItem.quantity < 1 ||
        cartItem.quantity > 99
      ) {
        throw new OrderError("Une quantité du panier est invalide.");
      }

      if (new Set(cartItem.modifierIds).size !== cartItem.modifierIds.length) {
        throw new OrderError(
          "Une option a été sélectionnée plusieurs fois.",
        );
      }

      const menuItem = menuItems.get(cartItem.menuItemId);

      if (!menuItem) {
        throw new OrderError("Un plat du panier est invalide.");
      }

      if (menuItem.currency !== restaurant.currency) {
        throw new OrderError(
          "La devise d'un plat ne correspond pas à celle du restaurant.",
          409,
        );
      }

      const groups = groupsByItem.get(cartItem.menuItemId) ?? [];
      const selectedModifiers = cartItem.modifierIds.map((id) => {
        const modifier = modifiersById.get(id);

        if (!modifier) {
          throw new OrderError("Un supplément sélectionné est invalide.");
        }

        const belongsToItem = groups.some(
          (group) => group.group_id === modifier.group_id,
        );

        if (!belongsToItem) {
          throw new OrderError(
            `Le supplément « ${modifier.name} » n'est pas associé à ce plat.`,
          );
        }

        return modifier;
      });

      for (const group of groups) {
        const selectedCount = selectedModifiers.filter(
          (modifier) => modifier.group_id === group.group_id,
        ).length;

        const minimum = group.is_required
          ? Math.max(1, group.min_selections)
          : group.min_selections;

        if (selectedCount < minimum) {
          throw new OrderError(
            `Sélectionnez au moins ${minimum} option(s) dans « ${group.group_name} ».`,
          );
        }

        if (
          group.max_selections !== null &&
          selectedCount > group.max_selections
        ) {
          throw new OrderError(
            `Vous avez sélectionné trop d'options dans « ${group.group_name} ».`,
          );
        }

        if (
          group.selection_type === "single" &&
          selectedCount > 1
        ) {
          throw new OrderError(
            `Une seule option est autorisée dans « ${group.group_name} ».`,
          );
        }
      }

      const quantity = BigInt(cartItem.quantity);
      const basePrice = BigInt(menuItem.price);

      const modifierUnitTotal = selectedModifiers.reduce(
        (total, modifier) =>
          total + BigInt(modifier.price_adjustment),
        0n,
      );

      const unitPrice = basePrice + modifierUnitTotal;
      const lineTotal = unitPrice * quantity;

      if (unitPrice < 0n || lineTotal < 0n) {
        throw new OrderError("Le montant d'un article est invalide.");
      }

      subtotal += lineTotal;

      return {
        menuItem,
        quantity: cartItem.quantity,
        selectedModifiers,
        unitPrice: unitPrice.toString(),
        lineTotal: lineTotal.toString(),
        specialInstructions:
          cartItem.specialInstructions?.trim() || null,
      };
    });

    if (subtotal <= 0n) {
      throw new OrderError("Le montant de la commande est invalide.");
    }

    // 8. Générer les numéros dans la transaction.
    const orderNumber = await nextDocumentNumber(
      client,
      restaurant.id,
      locationId,
      "order",
      "CMD-",
    );

    const invoiceNumber = await nextDocumentNumber(
      client,
      restaurant.id,
      locationId,
      "invoice",
      "FAC-",
    );

    // 9. Créer la commande.
    const orderResult = await client.query<{ id: string }>(
      `
        INSERT INTO orders (
          restaurant_id,
          location_id,
          session_id,
          guest_id,
          order_number,
          order_type,
          status,
          notes,
          subtotal,
          discount_total,
          tax_total,
          total,
          currency,
          placed_at
        )
        VALUES (
          $1, $2, NULL, NULL, $3, 'takeaway', 'pending',
          $4, $5, 0, 0, $5, $6, NOW()
        )
        RETURNING id
      `,
      [
        restaurant.id,
        locationId,
        orderNumber.value,
        input.notes?.trim() || null,
        subtotal.toString(),
        restaurant.currency,
      ],
    );

    const createdOrder = orderResult.rows[0];

if (!createdOrder) {
  throw new Error("La commande n'a pas pu être créée.");
}

const orderId = createdOrder.id;

    // 10. Créer les lignes de commande et leurs suppléments.
    for (const item of validatedItems) {
      const orderItemResult = await client.query<{ id: string }>(
        `
          INSERT INTO order_items (
            restaurant_id,
            location_id,
            order_id,
            menu_item_id,
            item_name,
            quantity,
            unit_price,
            discount_amount,
            tax_amount,
            total,
            special_instructions
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, 0, 0, $8, $9)
          RETURNING id
        `,
        [
          restaurant.id,
          locationId,
          orderId,
          item.menuItem.id,
          item.menuItem.name,
          item.quantity,
          item.menuItem.price,
          item.lineTotal,
          item.specialInstructions,
        ],
      );

      const createdOrderItem = orderItemResult.rows[0];

if (!createdOrderItem) {
  throw new Error("Une ligne de commande n'a pas pu être créée.");
}

const orderItemId = createdOrderItem.id;

      for (const modifier of item.selectedModifiers) {
        const modifierTotal =
          BigInt(modifier.price_adjustment) *
          BigInt(item.quantity);

        await client.query(
          `
            INSERT INTO order_item_modifiers (
              restaurant_id,
              location_id,
              order_item_id,
              modifier_id,
              modifier_name,
              quantity,
              unit_price,
              total
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          `,
          [
            restaurant.id,
            locationId,
            orderItemId,
            modifier.id,
            modifier.name,
            item.quantity,
            modifier.price_adjustment,
            modifierTotal.toString(),
          ],
        );
      }
    }

    // 11. Créer la facture.
    const invoiceResult = await client.query<{ id: string }>(
      `
        INSERT INTO invoices (
          restaurant_id,
          location_id,
          session_id,
          order_id,
          internal_number,
          status,
          currency,
          subtotal,
          discount_total,
          service_charge_total,
          tax_total,
          total
        )
        VALUES ($1, $2, NULL, $3, $4, 'draft', $5, $6, 0, 0, 0, $6)
        RETURNING id
      `,
      [
        restaurant.id,
        locationId,
        orderId,
        invoiceNumber.value,
        restaurant.currency,
        subtotal.toString(),
      ],
    );

    const createdInvoice = invoiceResult.rows[0];

if (!createdInvoice) {
  throw new Error("La facture n'a pas pu être créée.");
}

const invoiceId = createdInvoice.id;

    // 12. Enregistrer le paiement sans le confirmer.
    await client.query(
      `
        INSERT INTO payments (
          invoice_id,
          payment_method,
          amount,
          currency,
          status
        )
        VALUES ($1, $2, $3, $4, 'pending')
      `,
      [
        invoiceId,
        input.paymentMethod,
        subtotal.toString(),
        restaurant.currency,
      ],
    );

    // 13. Historique initial.
    await client.query(
      `
        INSERT INTO order_status_history (
          order_id,
          location_id,
          previous_status,
          new_status,
          note
        )
        VALUES ($1, $2, NULL, 'pending', 'Commande créée depuis le menu public')
      `,
      [orderId, locationId],
    );

    await client.query("COMMIT");

    return {
      orderId,
      orderNumber: orderNumber.display,
      invoiceId,
      invoiceNumber: invoiceNumber.display,
      status: "pending",
      paymentStatus: "pending",
      paymentMethod: input.paymentMethod,
      currency: restaurant.currency,
      subtotal: subtotal.toString(),
      total: subtotal.toString(),
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
