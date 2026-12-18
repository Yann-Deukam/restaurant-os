
import { Router, type Router as ExpressRouter } from "express";
import { z } from "zod";
import { authenticate } from "../middlewares/authenticate.js";

import {
  getModifierGroups,
  createModifierGroup,
  updateModifierGroup,
  archiveModifierGroup,
  createModifierOption,
  updateModifierOption,
  attachModifierGroupToItem,
  detachModifierGroupFromItem,
} from "../services/modifier.service.js";

const modifierRouter: ExpressRouter = Router();

const restaurantParamsSchema = z.object({
  restaurantId: z.string().uuid(),
});

const groupParamsSchema = restaurantParamsSchema.extend({
  groupId: z.string().uuid(),
});

const optionParamsSchema = groupParamsSchema.extend({
  modifierId: z.string().uuid(),
});

const itemGroupParamsSchema = restaurantParamsSchema.extend({
  itemId: z.string().uuid(),
  groupId: z.string().uuid(),
});

const groupSchema = z.object({
  name: z.string().trim().min(2).max(120),
  selectionType: z.enum(["single", "multiple"]),
  minSelections: z.number().int().min(0),
  maxSelections: z.number().int().min(1).nullable(),
  isRequired: z.boolean(),
}).refine(
  (data) =>
    data.maxSelections === null ||
    data.minSelections <= data.maxSelections,
  { message: "Minimum selections cannot exceed maximum selections." },
).refine(
  (data) => !data.isRequired || data.minSelections >= 1,
  { message: "A required group must have at least one minimum selection." },
).refine(
  (data) =>
    data.selectionType !== "single" ||
    (data.minSelections <= 1 &&
      (data.maxSelections === null || data.maxSelections === 1)),
  { message: "A single-selection group cannot allow multiple selections." },
);

const optionSchema = z.object({
  name: z.string().trim().min(1).max(120),
  priceAdjustment: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  displayOrder: z.number().int().min(0).optional(),
});

const optionUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  priceAdjustment: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional(),
  displayOrder: z.number().int().min(0).optional(),
  isAvailable: z.boolean().optional(),
}).refine((data) => Object.keys(data).length > 0);

const restaurantGroupsPath = "/restaurants/:restaurantId/groups";

// List all active groups and their options.
modifierRouter.get(
  restaurantGroupsPath,
  authenticate,
  async (req, res, next) => {
    try {
      const params = restaurantParamsSchema.safeParse(req.params);

      if (!params.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid request or authentication required.",
        });
      }

      const groups = await getModifierGroups(
        params.data.restaurantId,
        req.authUser.id,
      );

      if (!groups) {
        return res.status(404).json({
          success: false,
          message: "Restaurant not found or access denied.",
        });
      }

      return res.status(200).json({ success: true, data: groups });
    } catch (error) {
      next(error);
    }
  },
);

// Create a group.
modifierRouter.post(
  restaurantGroupsPath,
  authenticate,
  async (req, res, next) => {
    try {
      const params = restaurantParamsSchema.safeParse(req.params);
      const validation = groupSchema.safeParse(req.body);

      if (!params.success || !validation.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid modifier group information.",
          errors: validation.success ? undefined : validation.error.flatten(),
        });
      }

      const group = await createModifierGroup(
        params.data.restaurantId,
        req.authUser.id,
        validation.data,
      );

      if (!group) {
        return res.status(404).json({
          success: false,
          message: "Restaurant not found or access denied.",
        });
      }

      return res.status(201).json({ success: true, data: group });
    } catch (error) {
      next(error);
    }
  },
);

// Update a group.
modifierRouter.patch(
  `${restaurantGroupsPath}/:groupId`,
  authenticate,
  async (req, res, next) => {
    try {
      const params = groupParamsSchema.safeParse(req.params);
      const validation = groupSchema.safeParse(req.body);

      if (!params.success || !validation.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid modifier group information.",
          errors: validation.success ? undefined : validation.error.flatten(),
        });
      }

      const group = await updateModifierGroup(
        params.data.restaurantId,
        params.data.groupId,
        req.authUser.id,
        validation.data,
      );

      if (!group) {
        return res.status(404).json({
          success: false,
          message: "Modifier group not found or access denied.",
        });
      }

      return res.status(200).json({ success: true, data: group });
    } catch (error) {
      next(error);
    }
  },
);

// Archive a group.
modifierRouter.patch(
  `${restaurantGroupsPath}/:groupId/archive`,
  authenticate,
  async (req, res, next) => {
    try {
      const params = groupParamsSchema.safeParse(req.params);

      if (!params.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid modifier group request.",
        });
      }

      const group = await archiveModifierGroup(
        params.data.restaurantId,
        params.data.groupId,
        req.authUser.id,
      );

      if (!group) {
        return res.status(404).json({
          success: false,
          message: "Modifier group not found or access denied.",
        });
      }

      return res.status(200).json({ success: true, data: group });
    } catch (error) {
      next(error);
    }
  },
);

// Add an option to a group.
modifierRouter.post(
  `${restaurantGroupsPath}/:groupId/options`,
  authenticate,
  async (req, res, next) => {
    try {
      const params = groupParamsSchema.safeParse(req.params);
      const validation = optionSchema.safeParse(req.body);

      if (!params.success || !validation.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid modifier option information.",
          errors: validation.success ? undefined : validation.error.flatten(),
        });
      }

      const option = await createModifierOption(
        params.data.restaurantId,
        params.data.groupId,
        req.authUser.id,
        validation.data,
      );

      if (!option) {
        return res.status(404).json({
          success: false,
          message: "Modifier group not found or access denied.",
        });
      }

      return res.status(201).json({ success: true, data: option });
    } catch (error) {
      next(error);
    }
  },
);

// Update an option, including its availability.
modifierRouter.patch(
  `${restaurantGroupsPath}/:groupId/options/:modifierId`,
  authenticate,
  async (req, res, next) => {
    try {
      const params = optionParamsSchema.safeParse(req.params);
      const validation = optionUpdateSchema.safeParse(req.body);

      if (!params.success || !validation.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid modifier option information.",
          errors: validation.success ? undefined : validation.error.flatten(),
        });
      }

      const option = await updateModifierOption(
        params.data.restaurantId,
        params.data.groupId,
        params.data.modifierId,
        req.authUser.id,
        validation.data,
      );

      if (!option) {
        return res.status(404).json({
          success: false,
          message: "Modifier option not found or access denied.",
        });
      }

      return res.status(200).json({ success: true, data: option });
    } catch (error) {
      next(error);
    }
  },
);

// Attach a group to a menu item.
modifierRouter.post(
  `${restaurantGroupsPath}/:groupId/items/:itemId`,
  authenticate,
  async (req, res, next) => {
    try {
      const params = itemGroupParamsSchema.safeParse(req.params);

      if (!params.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid item or modifier group request.",
        });
      }

      const association = await attachModifierGroupToItem(
        params.data.restaurantId,
        params.data.itemId,
        params.data.groupId,
        req.authUser.id,
      );

      if (!association) {
        return res.status(404).json({
          success: false,
          message: "Menu item or modifier group not found, or access denied.",
        });
      }

      return res.status(200).json({
        success: true,
        data: association,
      });
    } catch (error) {
      next(error);
    }
  },
);

// Detach a group from a menu item.
modifierRouter.delete(
  `${restaurantGroupsPath}/:groupId/items/:itemId`,
  authenticate,
  async (req, res, next) => {
    try {
      const params = itemGroupParamsSchema.safeParse(req.params);

      if (!params.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid item or modifier group request.",
        });
      }

      const association = await detachModifierGroupFromItem(
        params.data.restaurantId,
        params.data.itemId,
        params.data.groupId,
        req.authUser.id,
      );

      if (!association) {
        return res.status(404).json({
          success: false,
          message: "Association not found or access denied.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Modifier group detached from menu item.",
        data: association,
      });
    } catch (error) {
      next(error);
    }
  },
);

export { modifierRouter };
