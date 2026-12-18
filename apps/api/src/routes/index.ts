
import { Router, type Router as ExpressRouter } from "express";

import { healthRouter } from "./health.js";
import { restaurantRouter } from "./restaurants.js";
import { authRouter } from "./auth.js";
import { organizationRouter } from "./organizations.js";
import { menuRouter } from "./menus.js";
import { locationRouter } from "./locations.js";
import { modifierRouter } from "./modifier.js";
import { orderRouter } from "./orders.js";


export const apiRouter: ExpressRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/restaurants", restaurantRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/organizations", organizationRouter);
apiRouter.use("/menus", menuRouter);
apiRouter.use("/locations", locationRouter);
apiRouter.use("/modifiers", modifierRouter);
apiRouter.use("/orders", orderRouter);
