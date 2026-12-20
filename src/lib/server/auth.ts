import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "./db";
import { sendEmail } from "./email";

// On Vercel the public URL comes from the platform unless BETTER_AUTH_URL is set.
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined;
const previewUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined;

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL ?? vercelUrl,
  trustedOrigins: [previewUrl, vercelUrl].filter((u): u is string => !!u),
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail(user.email, "איפוס סיסמה ב-Chess Academy", `לאיפוס הסיסמה פתחו את הקישור:\n${url}\n\nאם לא ביקשתם איפוס, אפשר להתעלם מההודעה.`);
    },
  },
  user: {
    deleteUser: { enabled: true },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 300, max: 3 },
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await prisma.profile.create({ data: { userId: user.id, displayName: user.name } });
          await prisma.subscription.create({ data: { userId: user.id } });
        },
      },
    },
  },
  plugins: [nextCookies()],
});

/** Returns the signed-in user for a request, or null. */
export async function getUser(headers: Headers) {
  const session = await auth.api.getSession({ headers });
  return session?.user ?? null;
}
