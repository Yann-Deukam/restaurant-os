import { z } from "zod";

export const createRestaurantSchema = z.object({
  name: z
    .string()
    .min(2, "Le nom doit contenir au moins 2 caractères.")
    .max(100, "Le nom ne peut pas dépasser 100 caractères."),

  currency: z
    .enum(["XAF", "EUR", "USD"])
    .default("XAF"),
});

export type CreateRestaurantInput = z.infer<
  typeof createRestaurantSchema
>;