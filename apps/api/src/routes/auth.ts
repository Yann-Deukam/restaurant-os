import { Router, type Router as ExpressRouter } from "express";
import { authenticate } from "../middlewares/authenticate.js";

const authRouter : ExpressRouter= Router();

authRouter.get("/me", authenticate, (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.authUser,
  });
});

export { authRouter };