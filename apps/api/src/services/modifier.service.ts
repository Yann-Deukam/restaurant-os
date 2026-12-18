
import { pool } from "../config/database.js";

interface ModifierGroupInput {
  name: string;
  selectionType: "single" | "multiple";
  minSelections: number;
  maxSelections: number | null;
  isRequired: boolean;
}

interface ModifierGroupUpdateInput extends ModifierGroupInput {}

interface ModifierOptionInput {
  name: string;
  priceAdjustment: number;
  displayOrder?: number | undefined;
}

interface ModifierOptionUpdateInput {
  name?: string | undefined;
  priceAdjustment?: number | undefined;
  displayOrder?: number | undefined;
  isAvailable?: boolean | undefined;
}

async function ensureModifierAccess(
  restaurantId: string,
  appwriteUserId: string,
) {
  const result = await pool.query(
    `
      SELECT r.id
      FROM restaurants r
      JOIN memberships m
        ON m.organization_id = r.organization_id
      WHERE r.id = $1
        AND m.appwrite_user_id = $2
        AND m.role IN ('owner', 'admin')
    `,
    [restaurantId, appwriteUserId],
  );

  return result.rowCount !== 0;
}

export async function getModifierGroups(
  restaurantId: string,
  appwriteUserId: string,
) {
  if (!(await ensureModifierAccess(restaurantId, appwriteUserId))) {
    return null;
  }

  const result = await pool.query(
    `
      SELECT
        g.id,
        g.name,
        g.selection_type,
        g.min_selections,
        g.max_selections,
        g.is_required,
        g.is_active,
        g.created_at,
        COALESCE(
          json_agg(
            json_build_object(
              'id', m.id,
              'name', m.name,
              'price_adjustment', m.price_adjustment,
              'is_available', m.is_available,
              'display_order', m.display_order
            )
            ORDER BY m.display_order, m.name
          ) FILTER (WHERE m.id IS NOT NULL),
          '[]'::json
        ) AS options
      FROM modifier_groups g
      LEFT JOIN modifiers m
        ON m.group_id = g.id
        AND m.restaurant_id = g.restaurant_id
      WHERE g.restaurant_id = $1
        AND g.is_active = TRUE
      GROUP BY g.id
      ORDER BY g.created_at DESC
    `,
    [restaurantId],
  );

  return result.rows;
}

export async function createModifierGroup(
  restaurantId: string,
  appwriteUserId: string,
  input: ModifierGroupInput,
) {
  if (!(await ensureModifierAccess(restaurantId, appwriteUserId))) {
    return null;
  }

  const result = await pool.query(
    `
      INSERT INTO modifier_groups (
        restaurant_id,
        name,
        selection_type,
        min_selections,
        max_selections,
        is_required,
        is_active
      )
      VALUES ($1, $2, $3, $4, $5, $6, TRUE)
      RETURNING *
    `,
    [
      restaurantId,
      input.name.trim(),
      input.selectionType,
      input.minSelections,
      input.maxSelections,
      input.isRequired,
    ],
  );

  return result.rows[0];
}

export async function updateModifierGroup(
  restaurantId: string,
  groupId: string,
  appwriteUserId: string,
  input: ModifierGroupUpdateInput,
) {
  if (!(await ensureModifierAccess(restaurantId, appwriteUserId))) {
    return null;
  }

  const result = await pool.query(
    `
      UPDATE modifier_groups
      SET
        name = $3,
        selection_type = $4,
        min_selections = $5,
        max_selections = $6,
        is_required = $7
      WHERE id = $1
        AND restaurant_id = $2
        AND is_active = TRUE
      RETURNING *
    `,
    [
      groupId,
      restaurantId,
      input.name.trim(),
      input.selectionType,
      input.minSelections,
      input.maxSelections,
      input.isRequired,
    ],
  );

  return result.rows[0] ?? null;
}

export async function archiveModifierGroup(
  restaurantId: string,
  groupId: string,
  appwriteUserId: string,
) {
  if (!(await ensureModifierAccess(restaurantId, appwriteUserId))) {
    return null;
  }

  const result = await pool.query(
    `
      UPDATE modifier_groups
      SET is_active = FALSE
      WHERE id = $1
        AND restaurant_id = $2
        AND is_active = TRUE
      RETURNING *
    `,
    [groupId, restaurantId],
  );

  return result.rows[0] ?? null;
}

export async function createModifierOption(
  restaurantId: string,
  groupId: string,
  appwriteUserId: string,
  input: ModifierOptionInput,
) {
  if (!(await ensureModifierAccess(restaurantId, appwriteUserId))) {
    return null;
  }

  const result = await pool.query(
    `
      INSERT INTO modifiers (
        group_id,
        restaurant_id,
        name,
        price_adjustment,
        is_available,
        display_order
      )
      SELECT
        g.id,
        g.restaurant_id,
        $3,
        $4,
        TRUE,
        $5
      FROM modifier_groups g
      WHERE g.id = $1
        AND g.restaurant_id = $2
        AND g.is_active = TRUE
      RETURNING *
    `,
    [
      groupId,
      restaurantId,
      input.name.trim(),
      input.priceAdjustment,
      input.displayOrder ?? 0,
    ],
  );

  return result.rows[0] ?? null;
}

export async function updateModifierOption(
  restaurantId: string,
  groupId: string,
  modifierId: string,
  appwriteUserId: string,
  input: ModifierOptionUpdateInput,
) {
  if (!(await ensureModifierAccess(restaurantId, appwriteUserId))) {
    return null;
  }

  const result = await pool.query(
    `
      UPDATE modifiers
      SET
        name = CASE
          WHEN $4::boolean THEN $5
          ELSE name
        END,
        price_adjustment = CASE
          WHEN $6::boolean THEN $7
          ELSE price_adjustment
        END,
        display_order = CASE
          WHEN $8::boolean THEN $9
          ELSE display_order
        END,
        is_available = CASE
          WHEN $10::boolean THEN $11
          ELSE is_available
        END
      WHERE id = $1
        AND group_id = $2
        AND restaurant_id = $3
      RETURNING *
    `,
    [
      modifierId,
      groupId,
      restaurantId,
      input.name !== undefined,
      input.name?.trim() ?? null,
      input.priceAdjustment !== undefined,
      input.priceAdjustment ?? null,
      input.displayOrder !== undefined,
      input.displayOrder ?? null,
      input.isAvailable !== undefined,
      input.isAvailable ?? null,
    ],
  );

  return result.rows[0] ?? null;
}

export async function attachModifierGroupToItem(
  restaurantId: string,
  itemId: string,
  groupId: string,
  appwriteUserId: string,
) {
  if (!(await ensureModifierAccess(restaurantId, appwriteUserId))) {
    return null;
  }

  const result = await pool.query(
    `
      INSERT INTO menu_item_modifier_groups (
        menu_item_id,
        modifier_group_id,
        restaurant_id,
        display_order
      )
      SELECT item.id, g.id, item.restaurant_id,
        COALESCE(
          (
            SELECT MAX(existing.display_order) + 1
            FROM menu_item_modifier_groups existing
            WHERE existing.menu_item_id = item.id
          ),
          0
        )
      FROM menu_items item
      JOIN modifier_groups g
        ON g.id = $3
        AND g.restaurant_id = item.restaurant_id
        AND g.is_active = TRUE
      WHERE item.id = $2
        AND item.restaurant_id = $1
        AND item.is_active = TRUE
        AND NOT EXISTS (
          SELECT 1
          FROM menu_item_modifier_groups existing
          WHERE existing.menu_item_id = item.id
            AND existing.modifier_group_id = g.id
            AND existing.restaurant_id = item.restaurant_id
        )
      RETURNING *
    `,
    [restaurantId, itemId, groupId],
  );

  if (result.rows[0]) return result.rows[0];

  // Distinguish an already-existing association from invalid IDs.
  const existing = await pool.query(
    `
      SELECT link.*
      FROM menu_item_modifier_groups link
      JOIN menu_items item
        ON item.id = link.menu_item_id
        AND item.restaurant_id = link.restaurant_id
      JOIN modifier_groups g
        ON g.id = link.modifier_group_id
        AND g.restaurant_id = link.restaurant_id
      WHERE link.restaurant_id = $1
        AND link.menu_item_id = $2
        AND link.modifier_group_id = $3
    `,
    [restaurantId, itemId, groupId],
  );

  return existing.rows[0] ?? null;
}

export async function detachModifierGroupFromItem(
  restaurantId: string,
  itemId: string,
  groupId: string,
  appwriteUserId: string,
) {
  if (!(await ensureModifierAccess(restaurantId, appwriteUserId))) {
    return null;
  }

  const result = await pool.query(
    `
      DELETE FROM menu_item_modifier_groups
      WHERE restaurant_id = $1
        AND menu_item_id = $2
        AND modifier_group_id = $3
      RETURNING *
    `,
    [restaurantId, itemId, groupId],
  );

  return result.rows[0] ?? null;
}
