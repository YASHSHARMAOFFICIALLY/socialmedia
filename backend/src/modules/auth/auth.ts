import { revokeUnverifiedLocalAccess } from "./claim.js";
import { betterAuth } from "better-auth";
import { username } from "better-auth/plugins";
import { PostgresDialect } from "kysely";
import type { Config } from "../../config/env.js";
import type { Db } from "../../infrastructure/database/db.js";
import type { Mailer } from "../../infrastructure/email/resend.js";

/** Kysely (used by Better Auth) talks to Postgres through our Db, so Workers/Node/PGlite all work. */
const dialect = (db: Db) =>
  new PostgresDialect({
    pool: {
      connect: async () => {
        const s = await db.session();
        return {
          query: async (sql: string, params?: readonly unknown[]) => {
            const r = await s.query(sql, params);
            return { rows: r.rows, rowCount: r.rowCount, command: r.command ?? "" };
          },
          release: () => void s.release(),
        };
      },
      end: async () => {},
    } as never,
  });

/** Personal Microsoft accounts (Outlook/Hotmail/Live) carry this fixed tenant id. */
const MS_CONSUMER_TENANT = "9188040d-6c67-4c5b-b112-36a304b66dad";

/**
 * Personal Microsoft accounts send no email_verified claim, so Better Auth treats their email as unverified and
 * refuses to sign them in to an existing account with that email ("account not linked"). Microsoft verifies
 * personal-account emails itself, so trust those. Work/school tenants are left alone: their admins can set any
 * email claim (nOAuth), so trusting them would allow account takeover.
 */
export function microsoftUser(p: { tid?: unknown; email?: unknown; preferred_username?: unknown }) {
  if (p.tid !== MS_CONSUMER_TENANT) return {};
  const email = [p.email, p.preferred_username].find((v): v is string => typeof v === "string" && v.includes("@"));
  return email ? { email, emailVerified: true } : {};
}

export function createAuth(db: Db, cfg: Config, mailer: Mailer) {
  if (!cfg.BETTER_AUTH_SECRET) throw new Error("BETTER_AUTH_SECRET is required");
  return betterAuth({
    secret: cfg.BETTER_AUTH_SECRET,
    ...(cfg.BETTER_AUTH_URL ? { baseURL: cfg.BETTER_AUTH_URL } : {}),
    trustedOrigins: cfg.CORS_ORIGINS,
    database: { dialect: dialect(db), type: "postgres" },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      requireEmailVerification: cfg.REQUIRE_EMAIL_VERIFICATION,
      sendResetPassword: async ({ user, url }) => {
        await mailer.send({ to: user.email, subject: "Reset your password", html: `<p><a href="${url}">Reset password</a> (expires soon)</p>` });
      },
    },
    emailVerification: {
      sendOnSignUp: true, autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => { await mailer.send({ to: user.email, subject: "Verify your email", html: `<p><a href="${url}">Verify your email address</a></p>` }); },
    },
    // Social sign-in, each on only when its id+secret are set. Google reuses the YouTube OAuth client; Microsoft covers
    // personal Outlook/Hotmail and work/school accounts. Redirect URIs: ${BETTER_AUTH_URL}/api/auth/callback/{google,microsoft}
    socialProviders: {
      ...(cfg.GOOGLE_CLIENT_ID && cfg.GOOGLE_CLIENT_SECRET
        ? { google: { clientId: cfg.GOOGLE_CLIENT_ID, clientSecret: cfg.GOOGLE_CLIENT_SECRET, prompt: "select_account" as const } }
        : {}),
      ...(cfg.MICROSOFT_CLIENT_ID && cfg.MICROSOFT_CLIENT_SECRET
        ? { microsoft: { clientId: cfg.MICROSOFT_CLIENT_ID, clientSecret: cfg.MICROSOFT_CLIENT_SECRET, tenantId: "common", prompt: "select_account" as const,
            // Graph photo fetch adds a round trip to every Microsoft login and often 404s on personal accounts.
            disableProfilePhoto: true, mapProfileToUser: microsoftUser } }
        : {}),
    },
    // An unverified password account must not block the real owner's Google/Microsoft sign-in (anyone can register
    // any email). Linking still needs a provider-verified email; the hook below then cuts the squatter's access.
    account: { accountLinking: { requireLocalEmailVerified: false } },
    databaseHooks: {
      account: {
        create: {
          after: async (account) => {
            if (account.providerId === "credential") return;
            await revokeUnverifiedLocalAccess(db, account.userId);
          },
        },
      },
    },
    plugins: [username()],
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    // Behind Cloudflare the real client address is cf-connecting-ip. Counters live in Postgres so they hold across isolates.
    advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] }, useSecureCookies: cfg.NODE_ENV === "production" },
    rateLimit: {
      enabled: cfg.NODE_ENV !== "test", storage: "database", window: 60, max: 100,
      customRules: {
        // Read-only and asked on every page view by signed-in users. The database limiter cost two
        // extra Worker -> Neon round trips per call (docs/perf-audit-2026-11-30.md); edge rate limiting covers abuse.
        "/get-session": false,
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-in/username": { window: 60, max: 5 },
        "/sign-up/email": { window: 3600, max: 10 },
        "/request-password-reset": { window: 3600, max: 5 },
        "/reset-password": { window: 3600, max: 10 },
        "/change-password": { window: 3600, max: 10 },
      },
    },
  });
}
export type Auth = ReturnType<typeof createAuth>;
