
import { Router, type Router as ExpressRouter } from "express";
import { z } from "zod";
import { authenticate } from "../middlewares/authenticate.js";
import { onboardOrganization, getUserOrganizations } from "../services/organization.service.js";

const organizationRouter:ExpressRouter = Router();

const onboardSchema = z.object({
  organizationName: z.string().trim().min(2).max(150),
  restaurantName: z.string().trim().min(2).max(150),
  currency: z.enum(["XAF", "XOF", "EUR", "USD"]).default("XAF"),
  timezone: z.string().min(1).default("Africa/Douala"),
});

organizationRouter.post("/onboard", authenticate, async (req, res, next) => {
  try {
    const validation = onboardSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid onboarding information.",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    if (!req.authUser) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const result = await onboardOrganization(
      validation.data,
      req.authUser.id,
    );

    return res.status(201).json({
      success: true,
      message: "Organization created successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
});


organizationRouter.get("/me", authenticate, async (req, res, next) => {
  try {
    if (!req.authUser) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const organizations = await getUserOrganizations(req.authUser.id);

    return res.status(200).json({
      success: true,
      data: organizations,
    });
  } catch (error) {
    next(error);
  }
});


export { organizationRouter };
