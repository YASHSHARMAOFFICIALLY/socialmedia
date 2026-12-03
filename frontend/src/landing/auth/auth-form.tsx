"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { safeNext } from "@/lib/safe-next";
import { markSignedIn, signOut, useSignedInUser } from "@/lib/session";
import { apiUrl } from "@/lib/site";
import { LogoMark } from "../sections/site-header";

// Login and sign-up against the backend's Better Auth endpoints. The session is the httpOnly
// cookie Better Auth sets; this page never sees or stores a token.
//   login:  email or username + password  (POST /sign-in/email or /sign-in/username)
//   signup: username + email + password    (POST /sign-up/email, username plugin)
//   Google: POST /sign-in/social returns Google's consent URL, then the browser goes there.
type Mode = "login" | "signup";
type Provider = "google" | "microsoft"; // Microsoft = Outlook, Hotmail, Live and work/school accounts
const PROVIDER_NAME: Record<Provider, string> = { google: "Google", microsoft: "Microsoft" };
const socialButton = "inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-line bg-white text-sm font-semibold text-ink transition-colors hover:border-ink disabled:opacity-60";
const AFTER_AUTH = "/dashboard";
// The button only works once the API has MICROSOFT_CLIENT_ID and _SECRET. Then set this in
// .env.production and redeploy.
const microsoftEnabled = process.env.NEXT_PUBLIC_MICROSOFT_SIGN_IN === "true";

type AuthResponse = { code?: string; token?: string; url?: string };

// Errors carry a JSON body too ({ code, message }), so the body is read either way and `ok` goes back
// to every caller, which checks it. An empty or non-JSON body becomes {}.
async function post(path: string, body: unknown) {
  // react-doctor-disable-next-line react-doctor/no-fetch-response-used-without-status-check -- see above
  const r = await fetch(`${apiUrl}/api/auth${path}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data: AuthResponse = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data };
}

function message(status: number, mode: Mode, code?: string) {
  if (status === 401) return "That email or username and password don't match.";
  if (status === 403) return "Verify your email first. We sent you a link when you signed up.";
  if (status === 429) return "Too many tries. Wait a minute and try again.";
  if (mode === "signup" && /USERNAME/i.test(code ?? "")) return code === "USERNAME_IS_ALREADY_TAKEN" ? "That username is taken. Try another." : "Usernames are 3 to 30 letters, numbers, dots or underscores.";
  if (mode === "signup" && /EXISTS|ALREADY/i.test(code ?? "")) return "An account with that email already exists. Log in instead.";
  if (mode === "signup" && /PASSWORD/i.test(code ?? "")) return "Use at least 10 characters for your password.";
  return "Something went wrong. Try again.";
}

// Google/Microsoft sign-in failures come back as ?error=<code> on this page (Better Auth errorCallbackURL).
function oauthMessage(code: string) {
  if (code === "account_not_linked") return "That email already has a PostRally account. Log in with your password below. Never got our verification email? Check your junk folder.";
  if (code === "access_denied") return "Sign-in was cancelled. Try again whenever you're ready.";
  if (code === "email_not_found") return "Your account has no email address we can use. Sign up with your email and a password instead.";
  if (/state|restart/i.test(code)) return "Sign-in took too long or was opened in another tab. Try again.";
  return "We couldn't sign you in that way. Try again, or use your email and password.";
}
const noSubscribe = () => () => {};

/** Where to land when there is no ?next=: the dashboard, or billing with the plan picked on /pricing. */
function defaultLanding(params: URLSearchParams): string {
  const plan = params.get("plan");
  if (!plan) {
    return AFTER_AUTH;
  }
  const query = new URLSearchParams({ plan, interval: params.get("interval") ?? "month" });
  return `/dashboard/billing?${query}`;
}

/** Absolute URL to land on after auth: ?next= when it is allowed (e.g. the MCP authorize flow), else defaultLanding. */
function afterAuthUrl(): string {
  const { origin, search } = window.location;
  const params = new URLSearchParams(search);
  const fallback = `${origin}${defaultLanding(params)}`;
  return safeNext(params.get("next"), origin, new URL(apiUrl).origin, fallback);
}
const readOauthError = () => new URLSearchParams(window.location.search).get("error");

const field = "mt-2 block w-full rounded-xl border border-line bg-white px-3.5 py-3 text-base text-ink placeholder:text-muted/70 focus-visible:border-ink";
const label = "block text-sm font-medium text-ink";

const NETWORK_ERROR = "Can't reach PostRally right now. Check your connection and try again.";

/** Which endpoint and body a submitted form maps to: sign-up, or log-in by email or by username. */
function credentialsRequest(form: FormData, signup: boolean): { path: string; body: Record<string, string> } {
  const password = String(form.get("password"));
  if (signup) {
    const username = String(form.get("username")).trim();
    const email = String(form.get("email")).trim();
    return { path: "/sign-up/email", body: { name: username, username, email, password } };
  }
  const id = String(form.get("identifier")).trim();
  if (id.includes("@")) {
    return { path: "/sign-in/email", body: { email: id, password } };
  }
  return { path: "/sign-in/username", body: { username: id, password } };
}

function submitLabel(busy: boolean, signup: boolean): string {
  if (busy) {
    return signup ? "Creating account…" : "Logging in…";
  }
  return signup ? "Create account" : "Log in";
}

export function AuthForm({ mode }: { mode: Mode }) {
  const [busy, setBusy] = useState<"form" | Provider | null>(null);
  const [formError, setError] = useState<string | null>(null);
  const oauthError = useSyncExternalStore(noSubscribe, readOauthError, () => null);
  const showOauthError = oauthError !== null && busy === null;
  const error = formError ?? (showOauthError ? oauthMessage(oauthError) : null);
  const [notice, setNotice] = useState<string | null>(null);
  const signup = mode === "signup";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const { path, body } = credentialsRequest(new FormData(e.currentTarget), signup);
    setBusy("form");
    setError(null);
    try {
      const res = await post(path, body);
      if (!res.ok) return setError(message(res.status, mode, res.data?.code));
      // Sign-up with required email verification returns no session: tell them to check the inbox.
      if (signup && !res.data?.token) return setNotice("Check your inbox and open the link we sent to finish signing up.");
      markSignedIn();
      window.location.assign(afterAuthUrl());   // may be the API origin (MCP authorize), so not router.push
    } catch {
      setError(NETWORK_ERROR);
    } finally {
      setBusy(null);
    }
  }

  async function social(provider: Provider) {
    setBusy(provider);
    setError(null);
    try {
      const { origin, pathname, search } = window.location;
      const back = new URLSearchParams(search);
      back.delete("error");   // Better Auth adds a fresh one
      const query = back.size ? `?${back}` : "";
      const res = await post("/sign-in/social", {
        provider,
        callbackURL: afterAuthUrl(),
        errorCallbackURL: `${origin}${pathname}${query}`,   // keeps ?next= for the retry
      });
      if (!res.ok || !res.data?.url) {
        return setError(`${PROVIDER_NAME[provider]} sign-in isn't available right now. Use your email or username instead.`);
      }
      markSignedIn();   // a failed or cancelled consent clears it on the next session check
      window.location.assign(res.data.url);
    } catch {
      setError(NETWORK_ERROR);
    } finally {
      setBusy(null);
    }
  }

  if (notice) {
    return <CheckInbox notice={notice} />;
  }

  return (
    <div>
      <h1 className="font-heading text-heading text-ink">{signup ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-3 text-base text-muted">
        {signup ? "Write once, post everywhere. It takes a minute." : "Log in to schedule, publish and check your posts."}
      </p>

      <SocialButtons busy={busy} onPick={social} />

      <div className="my-7 flex items-center gap-4 text-xs text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={submit} className="space-y-5">
        <CredentialFields signup={signup} />

        {error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy !== null}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-ink text-sm font-semibold text-white transition-colors hover:bg-ink/85 disabled:opacity-60"
        >
          {submitLabel(busy === "form", signup)}
        </button>
      </form>

      <p className="mt-8 text-sm text-muted">
        {signup ? "Already have an account? " : "New to PostRally? "}
        <Link
          href={signup ? "/login" : "/signup"}
          className="inline-flex min-h-11 items-center font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
        >
          {signup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}

function CheckInbox({ notice }: { notice: string }) {
  return (
    <div aria-live="polite">
      <h1 className="font-heading text-heading text-ink">Check your inbox</h1>
      <p className="mt-4 text-base text-muted">{notice}</p>
      <Link href="/login" className="mt-8 inline-flex min-h-11 items-center text-sm font-semibold text-ink underline underline-offset-4">
        Back to log in
      </Link>
    </div>
  );
}

function SocialButtons({ busy, onPick }: { busy: "form" | Provider | null; onPick: (p: Provider) => void }) {
  return (
    <>
      <button type="button" onClick={() => onPick("google")} disabled={busy !== null} className={`mt-8 ${socialButton}`}>
        <svg aria-hidden viewBox="0 0 24 24" className="size-5">
          <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8Z" />
          <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.1-4 1.1-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24Z" />
          <path fill="#FBBC05" d="M5.4 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
          <path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A11.9 11.9 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
        </svg>
        {busy === "google" ? "Opening Google…" : "Continue with Google"}
      </button>
      {microsoftEnabled && (
        <button type="button" onClick={() => onPick("microsoft")} disabled={busy !== null} className={`mt-3 ${socialButton}`}>
          <svg aria-hidden viewBox="0 0 24 24" className="size-5">
            <path fill="#F25022" d="M1 1h10.5v10.5H1z" />
            <path fill="#7FBA00" d="M12.5 1H23v10.5H12.5z" />
            <path fill="#00A4EF" d="M1 12.5h10.5V23H1z" />
            <path fill="#FFB900" d="M12.5 12.5H23V23H12.5z" />
          </svg>
          {busy === "microsoft" ? "Opening Microsoft…" : "Continue with Microsoft"}
        </button>
      )}
    </>
  );
}

function CredentialFields({ signup }: { signup: boolean }) {
  return (
    <>
      {signup ? (
        <>
          <div>
            <label htmlFor="username" className={label}>
              Username
            </label>
            <input
              id="username"
              name="username"
              required
              minLength={3}
              maxLength={30}
              pattern="[A-Za-z0-9_.]{3,30}"
              autoComplete="username"
              className={field}
            />
            <p className="mt-1.5 text-xs text-muted">3 to 30 letters, numbers, dots or underscores.</p>
          </div>
          <div>
            <label htmlFor="email" className={label}>
              Email
            </label>
            <input id="email" name="email" type="email" required autoComplete="email" className={field} />
          </div>
        </>
      ) : (
        <div>
          <label htmlFor="identifier" className={label}>
            Email or username
          </label>
          <input id="identifier" name="identifier" required autoComplete="username" className={field} />
        </div>
      )}
      <div>
        <label htmlFor="password" className={label}>
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={signup ? 10 : 1}
          maxLength={128}
          autoComplete={signup ? "new-password" : "current-password"}
          className={field}
        />
        {signup && <p className="mt-1.5 text-xs text-muted">At least 10 characters.</p>}
      </div>
    </>
  );
}

/** Shown instead of the form to someone who already has a session. */
function SignedIn({ label: name }: { label: string }) {
  const [failed, setFailed] = useState(false);

  async function logOut() {
    setFailed(false);
    const signedOut = await signOut();
    setFailed(!signedOut);
  }

  return (
    <div aria-live="polite">
      <h1 className="font-heading text-heading text-ink">You&apos;re logged in</h1>
      <p className="mt-4 text-base break-words text-muted">Signed in as {name}.</p>
      <Link
        href="/"
        className="mt-8 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-ink text-sm font-semibold text-white transition-colors hover:bg-ink/85"
      >
        Go to PostRally
      </Link>
      <button type="button" onClick={logOut} className={`mt-3 ${socialButton}`}>
        Log out
      </button>
      {failed && (
        <p role="alert" className="mt-3 text-sm text-red-800">
          Couldn&apos;t log you out. Check your connection and try again.
        </p>
      )}
    </div>
  );
}

/** The form for visitors; the signed-in panel once we know there is a session. */
function AuthContent({ mode }: { mode: Mode }) {
  const user = useSignedInUser();
  // ?next= belongs to a flow that is waiting on this page (MCP authorize): keep the form for it.
  const search = useSyncExternalStore(noSubscribe, () => window.location.search, () => "");
  const hasNext = new URLSearchParams(search).has("next");
  if (user && !hasNext) {
    return <SignedIn label={user.label} />;
  }
  return <AuthForm mode={mode} />;
}

// Page shell: form on the left, right side left blank (white) on purpose for now.
export function AuthPage({ mode }: { mode: Mode }) {
  return (
    <div className="grid min-h-dvh flex-1 bg-white font-sans text-ink lg:grid-cols-2">
      <main className="flex flex-col px-6 py-8 sm:px-12 lg:px-16">
        <Link href="/" className="inline-flex min-h-11 w-fit items-center gap-2.5 font-heading text-2xl text-ink">
          <LogoMark />
          PostRally
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <AuthContent mode={mode} />
        </div>
      </main>
      <div aria-hidden className="hidden bg-white lg:block" />
    </div>
  );
}
