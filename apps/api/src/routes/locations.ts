
import { Router, type Router as ExpressRouter } from "express";
import { z } from "zod";
import { authenticate } from "../middlewares/authenticate.js";

import {
  getRestaurantLocations,
  createLocation,
  updateLocation,
  deactivateLocation,
} from "../services/locations.service.js";

const locationRouter: ExpressRouter = Router();
console.log("LOCATION ROUTER LOADED");
// Validation des identifiants
const restaurantParamsSchema = z.object({
  restaurantId: z.string().uuid(),
});

const locationParamsSchema = z.object({
  restaurantId: z.string().uuid(),
  locationId: z.string().uuid(),
});

// Validation pour la création
const createLocationSchema = z.object({
  name: z.string().trim().min(2).max(150),
  code: z.string().trim().min(1).max(50),
  address: z.string().trim().max(500).nullable().optional(),
  city: z.string().trim().max(100).nullable().optional(),
  countryCode: z.string().length(2).default("CM"),
  timezone: z.string().trim().min(1).max(100).default("Africa/Douala"),
});

// Validation pour la modification
const updateLocationSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  code: z.string().trim().min(1).max(50).optional(),
  address: z.string().trim().max(500).nullable().optional(),
  city: z.string().trim().max(100).nullable().optional(),
  countryCode: z.string().length(2).optional(),
  timezone: z.string().trim().min(1).max(100).optional(),
  isActive: z.boolean().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "Au moins un champ doit être fourni." },
);

// GET : récupérer les locations d'un restaurant
locationRouter.get(
  "/restaurants/:restaurantId",
  authenticate,
  async (req, res, next) => {
    try {
      const params = restaurantParamsSchema.safeParse(req.params);

      if (!params.success) {
        return res.status(400).json({
          success: false,
          message: "Identifiant du restaurant invalide.",
        });
      }

      if (!req.authUser) {
        return res.status(401).json({
          success: false,
          message: "Authentification requise.",
        });
      }

      const locations = await getRestaurantLocations(
        params.data.restaurantId,
        req.authUser.id,
      );

      if (locations === null) {
        return res.status(403).json({
          success: false,
          message: "Accès non autorisé à ce restaurant.",
        });
      }

      return res.status(200).json({
        success: true,
        data: locations,
      });
    } catch (error) {
      next(error);
    }
  },
);

// POST : créer une location
locationRouter.post(
  "/restaurants/:restaurantId",
  authenticate,
  async (req, res, next) => {
    try {
      const params = restaurantParamsSchema.safeParse(req.params);

      if (!params.success) {
        return res.status(400).json({
          success: false,
          message: "Identifiant du restaurant invalide.",
        });
      }

      const validation = createLocationSchema.safeParse(req.body);

      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: "Informations de la location invalides.",
          errors: validation.error.flatten().fieldErrors,
        });
      }

      if (!req.authUser) {
        return res.status(401).json({
          success: false,
          message: "Authentification requise.",
        });
      }

      const location = await createLocation(
        params.data.restaurantId,
        req.authUser.id,
        validation.data,
      );

      if (!location) {
        return res.status(403).json({
          success: false,
          message: "Accès non autorisé à ce restaurant.",
        });
      }

      return res.status(201).json({
        success: true,
        message: "Location créée avec succès.",
        data: location,
      });
    } catch (error) {
      next(error);
    }
  },
);

// PATCH : modifier une location
locationRouter.patch(
  "/restaurants/:restaurantId/:locationId",
  authenticate,
  async (req, res, next) => {
    try {
      const params = locationParamsSchema.safeParse(req.params);

      if (!params.success) {
        return res.status(400).json({
          success: false,
          message: "Identifiants invalides.",
        });
      }

      const validation = updateLocationSchema.safeParse(req.body);

      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: "Informations de modification invalides.",
          errors: validation.error.flatten().fieldErrors,
        });
      }

      if (!req.authUser) {
        return res.status(401).json({
          success: false,
          message: "Authentification requise.",
        });
      }

      const location = await updateLocation(
        params.data.locationId,
        params.data.restaurantId,
        req.authUser.id,
        validation.data,
      );

      if (!location) {
        return res.status(404).json({
          success: false,
          message: "Location introuvable ou accès non autorisé.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Location modifiée avec succès.",
        data: location,
      });
    } catch (error) {
      next(error);
    }
  },
);

// DELETE : désactiver une location sans supprimer ses données
locationRouter.delete(
  "/restaurants/:restaurantId/:locationId",
  authenticate,
  async (req, res, next) => {
    try {
      const params = locationParamsSchema.safeParse(req.params);

      if (!params.success) {
        return res.status(400).json({
          success: false,
          message: "Identifiants invalides.",
        });
      }

      if (!req.authUser) {
        return res.status(401).json({
          success: false,
          message: "Authentification requise.",
        });
      }

      const location = await deactivateLocation(
        params.data.locationId,
        params.data.restaurantId,
        req.authUser.id,
      );

      if (!location) {
        return res.status(404).json({
          success: false,
          message: "Location introuvable ou déjà désactivée.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Location désactivée avec succès.",
        data: location,
      });
    } catch (error) {
      next(error);
    }
  },
);

export { locationRouter };
