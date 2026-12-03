import { Router, type Router as ExpressRouter } from "express";
import {
  createRestaurantSchema,
  type CreateRestaurantInput,
} from "../schemas/restaurant.schema.js";
import { validateBody } from "../middlewares/validate.js";

export const restaurantRouter: ExpressRouter = Router();

restaurantRouter.post(
  "/",
  validateBody(createRestaurantSchema),
  (request, response) => {
    const restaurant = request.body as CreateRestaurantInput;

    response.status(200).json({
      success: true,
      message: "Les données du restaurant sont valides.",
      data: restaurant,
    });
  },
);