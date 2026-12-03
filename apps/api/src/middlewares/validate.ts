import type { RequestHandler } from "express";
import { z } from "zod";

export const validateBody = (
  schema: z.ZodType,
): RequestHandler => {
  return (request, response, next) => {
    const result = schema.safeParse(request.body);

    if (!result.success) {
      response.status(400).json({
        success: false,
        error: {
          message: "Les données envoyées sont invalides.",
          details: result.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
      });

      return;
    }

    request.body = result.data;

    next();
  };
};