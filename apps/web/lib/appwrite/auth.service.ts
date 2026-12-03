
import { account, ID } from "./client";

interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export async function registerUser(input: RegisterInput) {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  const user = await account.create({
    userId: ID.unique(),
    name,
    email,
    password: input.password,
  });

  await account.createEmailPasswordSession({
    email,
    password: input.password,
  });

  await account.createEmailVerification({
    url: `${window.location.origin}/verify-email`,
  });

  return {
    userId: user.$id,
    name: user.name,
    email: user.email,
  };
}

export async function loginUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  await account.createEmailPasswordSession({
    email: normalizedEmail,
    password,
  });

  try {
    const user = await account.get();

    if (!user.emailVerification) {
      await account.deleteSession({ sessionId: "current" });

      throw new Error(
        "Votre adresse email n'est pas encore vérifiée. Consultez votre boîte mail.",
      );
    }

    return {
      userId: user.$id,
      name: user.name,
      email: user.email,
      emailVerification: user.emailVerification,
    };
  } catch (error) {
    // Do not keep a session if retrieving the account fails.
    try {
      await account.deleteSession({ sessionId: "current" });
    } catch {
      // The session may already have been deleted.
    }

    throw error;
  }
}

export async function logoutUser() {
  await account.deleteSession({ sessionId: "current" });
}

export async function getCurrentUser() {
  try {
    const user = await account.get();

    if (!user.emailVerification) {
      return null;
    }

    return {
      userId: user.$id,
      name: user.name,
      email: user.email,
      emailVerification: user.emailVerification,
    };
  } catch {
    return null;
  }
}

export async function completeEmailVerification(
  userId: string,
  secret: string,
) {
  return account.updateEmailVerification({
    userId,
    secret,
  });
}

export async function getAppwriteJWT() {
  const jwt = await account.createJWT();

  return jwt.jwt;
}