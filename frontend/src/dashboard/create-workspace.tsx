"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, send } from "./api";
import { chooseWorkspace, type Workspace } from "./workspace";

// First visit: nobody has a workspace yet (sign-up doesn't create one). One field, then the dashboard.
export function CreateWorkspace({ onCreated }: { onCreated: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
    if (!name) {
      setError("Give your workspace a name.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const created = await send<Workspace>("POST", "/workspaces", { name });
      chooseWorkspace(created.id);
      onCreated();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <h1 className="font-heading text-4xl text-foreground">Name your workspace</h1>
      <p className="mt-3 text-muted-foreground">
        A workspace holds your accounts, posts and teammates. Use your brand or your own name. You can
        rename it later.
      </p>
      <label htmlFor="ws-name" className="mt-8 block text-sm font-medium text-foreground">
        Workspace name
      </label>
      <Input
        id="ws-name"
        name="name"
        maxLength={120}
        autoComplete="organization"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "ws-error" : undefined}
        className="mt-2 h-11"
      />
      {error && (
        <p id="ws-error" role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={busy} className="mt-6 h-11 w-full">
        {busy ? "Creating…" : "Create workspace"}
      </Button>
    </form>
  );
}
