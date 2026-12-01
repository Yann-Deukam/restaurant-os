import { Router, type Router as ExpressRouter } from "express";

export const healthRouter:ExpressRouter = Router();

healthRouter.get("/", (_request, response) => {
  response.json({ status: "ok" });
});