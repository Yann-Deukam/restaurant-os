import { Account, Client } from "node-appwrite";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import type { AuthenticatedUser } from "../types/auth.js";

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const jwt = authorization.slice(7).trim();

    if (!jwt) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    const client = new Client()
      .setEndpoint(env.APPWRITE_ENDPOINT)
      .setProject(env.APPWRITE_PROJECT_ID)
      .setJWT(jwt);

    const account = new Account(client);

    const appwriteUser = await account.get();

    if (!appwriteUser.emailVerification) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email address first.",
      });
    }

    const authenticatedUser: AuthenticatedUser = {
      id: appwriteUser.$id,
      name: appwriteUser.name,
      email: appwriteUser.email,
      emailVerification: appwriteUser.emailVerification,
    };

    req.authUser = authenticatedUser;

    next();
  } catch (error) {
    const appwriteError = error as { code?: number };

    if (appwriteError.code === 401 || appwriteError.code === 403) {
      return res.status(401).json({
        success: false,
        message: "Your session is invalid or has expired.",
      });
    }

    next(error);
  }
}