"use client";

import { useState, type FormEvent } from "react";
import PlatformPicker, { type Platform as PickerPlatform } from "@/components/kokonutui/platform-picker";
import StackedEmptyState from "@/components/kokonutui/stacked-empty-state";
import { BlurFade } from "@/components/ui/blur-fade";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BrandGlyph } from "@/landing/components/brand-glyph";
import { approvalNote } from "@/landing/seo-pages";
import { Plug } from "lucide-react";
import { send, useApi } from "./api";
import { platformName } from "./board";
import { useWorkspaces } from "./workspace";
import { ErrorState, LoadingRows } from "./states";
import { errorLines, useToast } from "./toast";

// Connected accounts and the networks you can add (Kokonut platform-picker). OAuth networks leave for the
// platform and come back through /accounts; Bluesky, Mastodon and Telegram take credentials in the picker.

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

type BillingOverview = { features: { feature: string; limit: number | null }[] };

const statusLabel: Record<Account["status"], string> = {
  active: "Connected",
  needs_reauth: "Needs reconnecting",
  disconnected: "Disconnected",
};

export function AccountsPage() {
  const { current } = useWorkspaces();
  const base = current ? `/workspaces/${current.id}` : null;
  const accounts = useApi<Account[]>(base && `${base}/accounts?limit=100`);
  const platforms = useApi<Platform[]>("/platforms");
  const billing = useApi<BillingOverview>(base && `${base}/billing`);
  const limit = billing.data?.features.find((f) => f.feature === "connected_accounts")?.limit ?? null;

  return (
    <div className="max-w-5xl">
      <BlurFade>
        <h1 className="font-heading text-4xl text-foreground">Accounts</h1>
      </BlurFade>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
        <section aria-labelledby="connected-title">
          <h2 id="connected-title" className="text-lg font-semibold text-foreground">Connected</h2>
          <div className="mt-3">
            {accounts.error ? (
              <ErrorState what="your accounts" error={accounts.error} retry={() => void accounts.mutate()} />
            ) : !accounts.data || !base ? (
              <LoadingRows label="Loading your accounts" rows={2} />
            ) : accounts.data.length === 0 ? (
              <StackedEmptyState
                icon={Plug}
                title="No accounts connected yet"
                description="Pick a network on the right. One post can then go to every account you connect."
                actions={null}
                className="rounded-2xl border border-dashed py-10"
              />
            ) : (
              <ul className="divide-y rounded-2xl border">
                {accounts.data.map((account, i) => (
                  <BlurFade key={account.id} delay={i * 0.04}>
                    <li>
                      <AccountRow account={account} base={base} onChange={() => void accounts.mutate()} />
                    </li>
                  </BlurFade>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section aria-label="Add a network">
          {platforms.error ? (
            <ErrorState what="the networks" error={platforms.error} retry={() => void platforms.mutate()} />
          ) : !platforms.data || !accounts.data || !base ? (
            <LoadingRows label="Loading networks" rows={3} />
          ) : (
            <AddNetwork
              base={base}
              platforms={platforms.data}
              accounts={accounts.data}
              limit={limit}
              onConnected={() => void accounts.mutate()}
            />
          )}
          <p className="mt-3 text-sm text-muted-foreground">{approvalNote}</p>
        </section>
      </div>
    </div>
  );
}

type AddNetworkProps = {
  base: string;
  platforms: Platform[];
  accounts: Account[];
  limit: number | null;
  onConnected: () => void;
};

function AddNetwork({ base, platforms, accounts, limit, onConnected }: AddNetworkProps) {
  const toast = useToast();
  const byKey = new Map(platforms.map((p) => [p.platform, p]));

  const tiles: PickerPlatform[] = platforms.map((p) => {
    const name = platformName(p.platform);
    const connected = accounts.filter((a) => a.platform === p.platform && a.status !== "disconnected").length;
    return {
      id: p.platform,
      name,
      icon: <BrandGlyph name={name} className="size-4" />,
      connected,
      unavailable: !p.available || p.connect === null,
      hint: p.connect === "credentials" ? `Connect with the details from your ${name} settings.` : undefined,
    };
  });

  // OAuth: ask the API for the platform's sign-in page and go there; the browser comes back via /accounts.
  // Returns the picker's promise: it rejects on error (the step stays open) and never resolves on success,
  // because the browser is leaving for the network's sign-in page.
  function startOauth(tile: PickerPlatform): Promise<void> {
    const body = { platform: tile.id };
    const task = async () => {
      const { authorizationUrl } = await send<{ authorizationUrl: string }>("POST", `${base}/accounts/connect`, body);
      window.location.assign(authorizationUrl);
    };
    const run = task();
    toast.show(() => run, {
      loading: `Opening ${tile.name}`,
      success: [`Opening ${tile.name}`, "You'll come straight back here."],
      error: errorLines(`Couldn't open ${tile.name}`),
    });
    return run.then(() => new Promise<void>(() => {}));
  }

  function renderForm(tile: PickerPlatform, done: () => void) {
    const platform = byKey.get(tile.id);
    if (platform?.connect !== "credentials") {
      return null;
    }
    const finish = () => {
      onConnected();
      done();
    };
    return <CredentialsForm platform={platform} name={tile.name} base={base} onDone={finish} />;
  }

  const used = accounts.filter((a) => a.status !== "disconnected").length;
  return (
    <PlatformPicker
      title="Add a network"
      description="Pick where you post. You can connect several accounts on each."
      platforms={tiles}
      limit={limit ?? Math.max(used, 1)}
      onConnect={startOauth}
      renderForm={renderForm}
      className="max-w-none"
    />
  );
}

type CredentialsFormProps = { platform: Platform; name: string; base: string; onDone: () => void };

function CredentialsForm({ platform, name, base, onDone }: CredentialsFormProps) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const fields: Record<string, string> = {};
    for (const field of platform.fields ?? []) {
      fields[field.name] = String(data.get(field.name) ?? "").trim();
    }
    setBusy(true);
    const body = { platform: platform.platform, fields };
    const task = async () => {
      try {
        await send("POST", `${base}/accounts/connect-credentials`, body);
        onDone();
      } finally {
        setBusy(false);
      }
    };
    toast.show(task, {
      loading: `Connecting ${name}`,
      success: `${name} connected`,
      error: errorLines(`Couldn't connect ${name}`),
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3">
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
            className="mt-1 h-10"
          />
          {field.help && <p className="mt-1 text-xs text-muted-foreground">{field.help}</p>}
        </div>
      ))}
      <div className="flex justify-end">
        <Button type="submit" size="lg" className="rounded-full" disabled={busy}>
          {busy ? "Connecting…" : `Connect ${name}`}
        </Button>
      </div>
    </form>
  );
}

function AccountRow({ account, base, onChange }: { account: Account; base: string; onChange: () => void }) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const name = platformName(account.platform);
  const path = `${base}/accounts/${account.id}`;
  const active = account.status === "active";

  function reconnect() {
    setBusy(true);
    const task = async () => {
      try {
        const result = await send<{ authorizationUrl?: string }>("POST", `${path}/refresh`);
        if (result.authorizationUrl) {
          window.location.assign(result.authorizationUrl);
        } else {
          onChange();
        }
        return result;
      } finally {
        setBusy(false);
      }
    };
    toast.show(task, {
      loading: `Reconnecting ${name}`,
      success: (r) => (r.authorizationUrl ? `Opening ${name}` : `${name} reconnected`),
      error: errorLines(`Couldn't reconnect ${name}`),
    });
  }

  function disconnect() {
    setBusy(true);
    const task = async () => {
      try {
        await send("DELETE", path);
        onChange();
      } finally {
        setBusy(false);
      }
    };
    toast.show(task, {
      loading: `Disconnecting ${account.display_name}`,
      success: `${account.display_name} disconnected`,
      error: errorLines(`Couldn't disconnect ${account.display_name}`),
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-background ring-1 ring-foreground/10">
        <BrandGlyph name={name} className="size-5" />
      </span>
      <div className="min-w-40 flex-1">
        <p className="truncate font-medium text-foreground">{account.display_name}</p>
        <p className="truncate text-sm text-muted-foreground">
          {name}
          {account.username && ` · @${account.username}`}
        </p>
      </div>
      {/* Connected is the normal state: only a problem gets a badge, with its reason, across the full row. */}
      {!active && (
        <p className="order-last flex w-full flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="destructive">{statusLabel[account.status]}</Badge>
          {account.last_error}
        </p>
      )}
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
            {!active && (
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
