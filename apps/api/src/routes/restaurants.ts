
import { Router, type Router as ExpressRouter } from "express";
import { z } from "zod";
import { authenticate } from "../middlewares/authenticate.js";
import {
  createRestaurant,
  updateRestaurant,
} from "../services/restaurant.service.js";

const restaurantRouter: ExpressRouter = Router();

const createRestaurantSchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().trim().min(2).max(150),
  currency: z.enum(["XAF", "XOF", "EUR", "USD"]).default("XAF"),
  timezone: z.string().min(1).max(100).default("Africa/Douala"),
});

restaurantRouter.post("/", authenticate, async (req, res, next) => {
  try {
    const validation = createRestaurantSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid restaurant information.",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    if (!req.authUser) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const restaurant = await createRestaurant(
      validation.data,
      req.authUser.id,
    );

    if (!restaurant) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to manage this organization.",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Restaurant created successfully.",
      data: restaurant,
    });
  } catch (error) {
    next(error);
  }
});


const updateRestaurantSchema = z.object({
  name: z.string().trim().min(2).max(150),
  currency: z.enum(["XAF", "XOF", "EUR", "USD"]),
  timezone: z.string().min(1).max(100),
});

restaurantRouter.patch(
  "/:restaurantId",
  authenticate,
  async (req, res, next) => {
    try {
      const params = z.object({
        restaurantId: z.string().uuid(),
      }).safeParse(req.params);

      if (!params.success) {
        return res.status(400).json({
          success: false,
          message: "Identifiant du restaurant invalide.",
        });
      }

      const validation = updateRestaurantSchema.safeParse(req.body);

      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: "Informations du restaurant invalides.",
          errors: validation.error.flatten().fieldErrors,
        });
      }

      if (!req.authUser) {
        return res.status(401).json({
          success: false,
          message: "Authentification requise.",
        });
      }

      const restaurant = await updateRestaurant(
        params.data.restaurantId,
        req.authUser.id,
        validation.data,
      );

      if (!restaurant) {
        return res.status(404).json({
          success: false,
          message: "Restaurant introuvable ou accès non autorisé.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Restaurant modifié avec succès.",
        data: {
          id: restaurant.id,
          organizationId: restaurant.organization_id,
          name: restaurant.name,
          slug: restaurant.slug,
          currency: restaurant.default_currency,
          timezone: restaurant.timezone,
          status: restaurant.status,
          updatedAt: restaurant.updated_at,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);


export { restaurantRouter };
