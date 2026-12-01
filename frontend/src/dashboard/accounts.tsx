"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BrandGlyph } from "@/landing/components/brand-glyph";
import { approvalNote } from "@/landing/seo-pages";
import { ApiError, send, useApi } from "./api";
import { platformName } from "./board";
import { useWorkspaces } from "./workspace";
import { EmptyState, ErrorState, LoadingRows } from "./states";

// Connected accounts and the networks you can add. OAuth networks leave for the platform and come back
// through /accounts (the backend's APP_URL redirect); Bluesky, Mastodon and Telegram take credentials here.

type Account = {
  id: string;
  platform: string;
  display_name: string;
  username: string | null;
  status: "active" | "needs_reauth" | "disconnected";
  last_error: string | null;
};

type Field = { name: string; label: string; secret: boolean; help?: string };

type Platform = {
  platform: string;
  available: boolean;
  connect: "oauth" | "credentials" | null;
  fields?: Field[];
};

const errorText = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Try again.");

export function AccountsPage() {
  const { current } = useWorkspaces();
  const base = current ? `/workspaces/${current.id}` : null;
  const accounts = useApi<Account[]>(base && `${base}/accounts?limit=100`);
  const platforms = useApi<Platform[]>("/platforms");

  return (
    <div className="max-w-3xl">
      <h1 className="font-heading text-4xl text-foreground">Accounts</h1>

      <section aria-labelledby="connected-title" className="mt-8">
        <h2 id="connected-title" className="text-lg font-semibold text-foreground">Connected</h2>
        <div className="mt-3">
          {accounts.error ? (
            <ErrorState what="your accounts" error={accounts.error} retry={() => void accounts.mutate()} />
          ) : !accounts.data || !base ? (
            <LoadingRows label="Loading your accounts" rows={2} />
          ) : accounts.data.length === 0 ? (
            <EmptyState title="No accounts connected yet">
              Add a network below to start posting to it.
            </EmptyState>
          ) : (
            <ul className="divide-y rounded-lg border">
              {accounts.data.map((account) => (
                <li key={account.id}>
                  <AccountRow account={account} base={base} onChange={() => void accounts.mutate()} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="add-title" className="mt-10">
        <h2 id="add-title" className="text-lg font-semibold text-foreground">Add a network</h2>
        <p className="mt-1 text-sm text-muted-foreground">{approvalNote}</p>
        <div className="mt-3">
          {platforms.error ? (
            <ErrorState what="the networks" error={platforms.error} retry={() => void platforms.mutate()} />
          ) : !platforms.data || !base ? (
            <LoadingRows label="Loading networks" rows={3} />
          ) : (
            <ul className="divide-y rounded-lg border">
              {platforms.data.map((p) => (
                <li key={p.platform}>
                  <PlatformRow platform={p} base={base} onConnected={() => void accounts.mutate()} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

const statusLabel: Record<Account["status"], string> = {
  active: "Connected",
  needs_reauth: "Needs reconnecting",
  disconnected: "Disconnected",
};

function AccountRow({ account, base, onChange }: { account: Account; base: string; onChange: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = platformName(account.platform);
  const path = `${base}/accounts/${account.id}`;

  async function reconnect() {
    setBusy(true);
    setError(null);
    try {
      const result = await send<{ status: string; authorizationUrl?: string }>("POST", `${path}/refresh`);
      if (result.authorizationUrl) {
        window.location.assign(result.authorizationUrl);
        return;
      }
      onChange();
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  }

  async function disconnect() {
    setBusy(true);
    setError(null);
    try {
      await send("DELETE", path);
      onChange();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3 p-3">
      <BrandGlyph name={name} className="size-5" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-foreground">{account.display_name}</p>
        <p className="truncate text-sm text-muted-foreground">
          {name}
          {account.username && ` · @${account.username}`}
          {" · "}
          <span className={account.status === "active" ? "text-[#1d7a45]" : "text-destructive"}>
            {statusLabel[account.status]}
          </span>
        </p>
        {account.last_error && account.status !== "active" && (
          <p className="mt-1 text-sm text-muted-foreground">{account.last_error}</p>
        )}
        {error && <p role="alert" className="mt-1 text-sm text-destructive">{error}</p>}
      </div>
      <div className="flex gap-2">
        {confirming ? (
          <>
            <Button variant="destructive" size="lg" disabled={busy} onClick={disconnect}>
              Disconnect {name}
            </Button>
            <Button variant="outline" size="lg" disabled={busy} onClick={() => setConfirming(false)}>
              Keep
            </Button>
          </>
        ) : (
          <>
            {account.status !== "active" && (
              <Button size="lg" disabled={busy} onClick={reconnect}>
                Reconnect
              </Button>
            )}
            <Button variant="outline" size="lg" disabled={busy} onClick={() => setConfirming(true)}>
              Disconnect
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

function PlatformRow({ platform, base, onConnected }: { platform: Platform; base: string; onConnected: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = platformName(platform.platform);
  const usable = platform.available && platform.connect !== null;

  async function startOauth() {
    setBusy(true);
    setError(null);
    try {
      const body = { platform: platform.platform };
      const result = await send<{ authorizationUrl: string }>("POST", `${base}/accounts/connect`, body);
      window.location.assign(result.authorizationUrl);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  async function submitCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const fields: Record<string, string> = {};
    for (const field of platform.fields ?? []) {
      fields[field.name] = String(data.get(field.name) ?? "").trim();
    }
    setBusy(true);
    setError(null);
    try {
      const body = { platform: platform.platform, fields };
      await send("POST", `${base}/accounts/connect-credentials`, body);
      setOpen(false);
      onConnected();
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  }

  function onConnect() {
    if (platform.connect === "oauth") {
      void startOauth();
      return;
    }
    setOpen((v) => !v);
  }

  return (
    <div className="p-3">
      <div className="flex items-center gap-3">
        <BrandGlyph name={name} className="size-5" />
        <p className="flex-1 font-medium text-foreground">{name}</p>
        {usable ? (
          <Button variant="outline" size="lg" disabled={busy} onClick={onConnect} aria-expanded={platform.connect === "credentials" ? open : undefined}>
            {busy && platform.connect === "oauth" ? "Opening…" : `Connect ${name}`}
          </Button>
        ) : (
          <span className="text-sm text-muted-foreground">Not available yet</span>
        )}
      </div>
      {error && !open && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
      {open && (
        <form onSubmit={submitCredentials} className="mt-3 space-y-3 rounded-lg bg-muted p-3">
          {(platform.fields ?? []).map((field) => (
            <div key={field.name}>
              <label htmlFor={`${platform.platform}-${field.name}`} className="block text-sm font-medium text-foreground">
                {field.label}
              </label>
              <Input
                id={`${platform.platform}-${field.name}`}
                name={field.name}
                type={field.secret ? "password" : "text"}
                autoComplete="off"
                required
                className="mt-1 h-10 bg-background"
              />
              {field.help && <p className="mt-1 text-xs text-muted-foreground">{field.help}</p>}
            </div>
          ))}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? "Connecting…" : `Connect ${name}`}
          </Button>
        </form>
      )}
    </div>
  );
}
