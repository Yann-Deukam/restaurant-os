
import { Router, type Router as ExpressRouter } from "express";
import { z } from "zod";

import {
  createPublicTakeawayOrder,
  OrderError,
} from "../services/orders.service.js";

export const orderRouter: ExpressRouter = Router();

const checkoutSchema = z.object({
  paymentMethod: z.enum([
    "cash",
    "mtn_momo",
    "orange_money",
    "card",
  ]),

  notes: z.string().trim().max(1000).optional(),

  items: z.array(
    z.object({
      menuItemId: z.string().uuid(),
      quantity: z.number().int().min(1).max(99),
      modifierIds: z.array(z.string().uuid()).default([]),
      specialInstructions: z.string().trim().max(500).optional(),
    }),
  ).min(1).max(50),
});

orderRouter.post("/public/:slug", async (req, res) => {
  try {
    const slug = String(req.params.slug ?? "");

    if (!slug) {
      return res.status(400).json({
        success: false,
        message: "Restaurant invalide.",
      });
    }

    const parsed = checkoutSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Les informations de la commande sont invalides.",
        errors: parsed.error.flatten(),
      });
    }

    const result = await createPublicTakeawayOrder(
      slug,
      parsed.data,
    );

    return res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    if (error instanceof OrderError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Public checkout error:", error);

    return res.status(500).json({
      success: false,
      message: "Une erreur est survenue lors de la création de la commande.",
    });
  }
});
