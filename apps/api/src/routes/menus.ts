
import { Router, type Router as ExpressRouter } from "express";
import { z } from "zod";
import { authenticate } from "../middlewares/authenticate.js";

import {
  getRestaurantMenu,
  createMenuCategory,
  createMenuItem,
  updateMenuPublication,
  getPublicMenu,
} from "../services/menu.service.js";

const menuRouter: ExpressRouter = Router();

const restaurantParamsSchema = z.object({
  restaurantId: z.string().uuid(),
});

const categorySchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().max(1000).optional(),
  imageUrl: z.string().url().optional(),
  displayOrder: z.number().int().min(0).optional(),
});

const menuItemSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().trim().min(2).max(150),
  description: z.string().max(2000).optional(),
  imageUrl: z.string().url().optional(),
  price: z.number().int().min(0),
  preparationTimeMinutes: z.number().int().min(0).max(1440).optional(),
  displayOrder: z.number().int().min(0).optional(),
});

const publicationSchema = z.object({
  isPublished: z.boolean(),
});

// Route publique : consultation par slug
menuRouter.get("/public/:slug", async (req, res, next) => {
  try {
    const slug = z.string().min(1).max(150).safeParse(req.params.slug);

    if (!slug.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu address.",
      });
    }

    const menu = await getPublicMenu(slug.data);

    if (!menu) {
      return res.status(404).json({
        success: false,
        message: "Menu not found or not published.",
      });
    }

    return res.status(200).json({
      success: true,
      data: menu,
    });
  } catch (error) {
    next(error);
  }
});

// Routes privées : gestion du menu
menuRouter.get(
  "/restaurants/:restaurantId",
  authenticate,
  async (req, res, next) => {
    try {
      const params = restaurantParamsSchema.safeParse(req.params);

      if (!params.success || !req.authUser) {
        return res.status(401).json({
          success: false,
          message: "Invalid request or authentication required.",
        });
      }

      const menu = await getRestaurantMenu(
        params.data.restaurantId,
        req.authUser.id,
      );

      if (!menu) {
        return res.status(404).json({
          success: false,
          message: "Restaurant not found or access denied.",
        });
      }

      return res.status(200).json({
        success: true,
        data: menu,
      });
    } catch (error) {
      next(error);
    }
  },
);

menuRouter.post(
  "/restaurants/:restaurantId/categories",
  authenticate,
  async (req, res, next) => {
    try {
      const params = restaurantParamsSchema.safeParse(req.params);
      const validation = categorySchema.safeParse(req.body);

      if (!params.success || !validation.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid category information.",
        });
      }

      const category = await createMenuCategory(
        params.data.restaurantId,
        req.authUser.id,
        validation.data,
      );

      if (!category) {
        return res.status(404).json({
          success: false,
          message: "Restaurant not found or access denied.",
        });
      }

      return res.status(201).json({
        success: true,
        data: category,
      });
    } catch (error) {
      next(error);
    }
  },
);

menuRouter.post(
  "/restaurants/:restaurantId/items",
  authenticate,
  async (req, res, next) => {
    try {
      const params = restaurantParamsSchema.safeParse(req.params);
      const validation = menuItemSchema.safeParse(req.body);

      if (!params.success || !validation.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid menu item information.",
        });
      }

      const item = await createMenuItem(
        params.data.restaurantId,
        req.authUser.id,
        validation.data,
      );

      if (!item) {
        return res.status(404).json({
          success: false,
          message: "Restaurant or category not found.",
        });
      }

      return res.status(201).json({
        success: true,
        data: item,
      });
    } catch (error) {
      next(error);
    }
  },
);

menuRouter.patch(
  "/restaurants/:restaurantId/publication",
  authenticate,
  async (req, res, next) => {
    try {
      const params = restaurantParamsSchema.safeParse(req.params);
      const validation = publicationSchema.safeParse(req.body);

      if (!params.success || !validation.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid publication request.",
        });
      }

      const menu = await updateMenuPublication(
        params.data.restaurantId,
        req.authUser.id,
        validation.data.isPublished,
      );

      if (!menu) {
        return res.status(404).json({
          success: false,
          message: "Restaurant not found or access denied.",
        });
      }

      return res.status(200).json({
        success: true,
        message: validation.data.isPublished
          ? "Menu published successfully."
          : "Menu unpublished successfully.",
        data: menu,
      });
    } catch (error) {
      next(error);
    }
  },
);

export { menuRouter };
