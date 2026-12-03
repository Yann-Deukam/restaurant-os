
import type { ErrorRequestHandler } from "express";
import { env } from "../config/env.js";

export const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  _next,
) => {
  console.error(error);

  const statusCode =
    typeof error.status === "number" ? error.status : 500;

  response.status(statusCode).json({
    success: false,
    error: {
      message:
        env.NODE_ENV === "production"
          ? "Une erreur interne est survenue."
          : error.message,
    },
  });
};
