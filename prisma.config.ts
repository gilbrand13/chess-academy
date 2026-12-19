import { defineConfig } from "prisma/config";

// Next.js loads .env files itself; the Prisma CLI does not, so load them here.
try {
  process.loadEnvFile(".env");
} catch {
  // No .env file (e.g. on Vercel, where variables come from the environment).
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need a direct (unpooled) connection; Neon's Vercel integration provides one.
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
  },
});
