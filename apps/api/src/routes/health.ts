
import { Router, type Router as ExpressRouter } from "express";
import { checkDatabaseConnection } from "../config/database.js";

export const healthRouter: ExpressRouter = Router();

healthRouter.get("/", async (_request, response) => {
  try {
    const database = await checkDatabaseConnection();

    response.json({
      status: "ok",
      database: "connected",
      connected_at: database.connected_at,
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    response.status(503).json({
      status: "error",
      database: "disconnected",
    });
  }
});
