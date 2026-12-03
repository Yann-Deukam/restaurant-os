import { Router, type Router as ExpressRouter } from "express";
import { healthRouter } from "./health.js";
import { restaurantRouter } from "./restaurants.js";

export const apiRouter: ExpressRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/restaurants", restaurantRouter);