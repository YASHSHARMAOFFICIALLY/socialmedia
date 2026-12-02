"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BrandGlyph } from "@/landing/components/brand-glyph";
import { cn } from "@/lib/utils";
import { ApiError, send, useApi } from "./api";
import { useWorkspaces } from "./workspace";
import { platformName } from "./board";
import { EmptyState, ErrorState, LoadingRows } from "./states";
import { postProblems, type Issue } from "./post-problems";

// Write once, pick accounts, then save as draft, schedule or publish now. Layout after Kokonut's ai-prompt
// (one box: text on top, controls in a footer bar), built from our shadcn parts. The backend checks each
// network's rules; anything it rejects is listed per account and the post stays a draft.

type Account = { id: string; platform: string; display_name: string; status: string };
type When = "draft" | "schedule" | "now";
type ApiReport = {
  publishable: boolean;
  issues: Issue[];
  variants: { accountName: string; platform: string; issues: Issue[]; publishBlockers: string[] }[];
};

const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

const whenLabels: Record<When, string> = { draft: "Save draft", schedule: "Schedule", now: "Publish now" };

/** The backend's report in plain words, with network display names ("x" -> "X"). */
function problems(report: ApiReport): string[] {
  const variants = report.variants.map((v) => ({ ...v, network: platformName(v.platform) }));
  return postProblems({ issues: report.issues, variants });
}

/** Earliest allowed value for the datetime-local input: now, in local wall-clock time. */
function nowLocal(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export function ComposerPage() {
  const { current } = useWorkspaces();
  const base = current ? `/workspaces/${current.id}` : null;
  const accounts = useApi<Account[]>(base && `${base}/accounts?limit=100`);

  return (
    <div className="max-w-3xl">
      <h1 className="font-heading text-4xl text-foreground">New post</h1>
      <div className="mt-6">
        {accounts.error ? (
          <ErrorState what="your accounts" error={accounts.error} retry={() => void accounts.mutate()} />
        ) : !accounts.data || !base ? (
          <LoadingRows label="Loading your accounts" rows={3} />
        ) : (
          <Composer base={base} accounts={accounts.data.filter((a) => a.status === "active")} />
        )}
      </div>
    </div>
  );
}

function Composer({ base, accounts }: { base: string; accounts: Account[] }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [when, setWhen] = useState<When>("draft");
  const [at, setAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  // Set once the post exists, so a retry after a rejected check updates it instead of making a second one.
  const [postId, setPostId] = useState<string | null>(null);

  const needsAccounts = when !== "draft" && picked.length === 0;
  const canSubmit = text.trim().length > 0 && !needsAccounts && !(when === "schedule" && !at) && !busy;

  function toggle(id: string, on: boolean) {
    setPicked((ids) => (on ? [...ids, id] : ids.filter((x) => x !== id)));
  }

  async function savePost(): Promise<string> {
    if (postId === null) {
      const variants = picked.map((accountId) => ({ accountId }));
      const post = await send<{ id: string }>("POST", `${base}/posts`, { body: text, variants });
      setPostId(post.id);
      return post.id;
    }
    const path = `${base}/posts/${postId}`;
    await send("PATCH", path, { body: text });
    for (const accountId of picked) {
      await send("PUT", `${path}/variants/${accountId}`, {});
    }
    return postId;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setErrors([]);
    try {
      const id = await savePost();
      const postPath = `${base}/posts/${id}`;
      if (when !== "draft") {
        const report = await send<ApiReport>("POST", `${postPath}/validate`);
        if (!report.publishable) {
          setErrors(["Saved as a draft. Fix these, then schedule it again:", ...problems(report)]);
          setBusy(false);
          return;
        }
        if (when === "schedule") {
          await send("POST", `${postPath}/schedule`, { localDateTime: at, timezone, accountIds: picked });
        } else {
          await send("POST", `${postPath}/publish`, { accountIds: picked });
        }
      }
      router.push(when === "schedule" ? "/dashboard/calendar" : "/dashboard");
    } catch (e) {
      setErrors([e instanceof ApiError ? e.message : "Something went wrong. Try again."]);
      setBusy(false);
    }
  }

  if (accounts.length === 0) {
    return (
      <EmptyState title="Connect an account first">
        <Link href="/dashboard/accounts" className="font-medium text-foreground underline">
          Connect an account
        </Link>{" "}
        to choose where this post goes.
      </EmptyState>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card className="gap-0 py-0">
        <CardContent className="p-0">
          <Label htmlFor="post-text" className="sr-only">Post text</Label>
          <Textarea
            id="post-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What do you want to say?"
            className="field-sizing-content min-h-40 resize-none rounded-none border-0 p-4 text-base shadow-none focus-visible:ring-0"
          />
        </CardContent>
        <CardFooter className="justify-between border-t bg-muted/50 px-4 py-2 text-sm text-muted-foreground">
          <span className="tabular-nums" aria-live="polite">{text.length} characters</span>
          <span>Each network&apos;s limits are checked before it goes out.</span>
        </CardFooter>
      </Card>

      <fieldset>
        <legend className="text-sm font-semibold text-foreground">Post to</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {accounts.map((account) => {
            const name = platformName(account.platform);
            const on = picked.includes(account.id);
            return (
              <Label
                key={account.id}
                className={cn(
                  "flex h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 font-normal",
                  on && "border-foreground bg-muted",
                )}
              >
                <Checkbox checked={on} onCheckedChange={(v) => toggle(account.id, v === true)} />
                <BrandGlyph name={name} className="size-4" />
                <span>{account.display_name}</span>
                <span className="sr-only">on {name}</span>
              </Label>
            );
          })}
        </div>
        {needsAccounts && <p className="mt-2 text-sm text-muted-foreground">Pick at least one account.</p>}
      </fieldset>

      <fieldset>
        <legend className="text-sm font-semibold text-foreground">When</legend>
        <div className="mt-2 flex flex-wrap items-center gap-2" role="radiogroup">
          {(Object.keys(whenLabels) as When[]).map((key) => (
            <Button
              key={key}
              type="button"
              role="radio"
              aria-checked={when === key}
              variant={when === key ? "secondary" : "outline"}
              size="lg"
              className={cn(when === key && "border-foreground")}
              onClick={() => setWhen(key)}
            >
              {key === "draft" ? "Draft" : key === "schedule" ? "Later" : "Now"}
            </Button>
          ))}
          {when === "schedule" && (
            <>
              <Label htmlFor="post-at" className="sr-only">Date and time</Label>
              <Input
                id="post-at"
                type="datetime-local"
                min={nowLocal()}
                value={at}
                onChange={(e) => setAt(e.target.value)}
                required
                className="h-9 w-auto"
              />
              <span className="text-sm text-muted-foreground">{timezone.replace(/_/g, " ")}</span>
            </>
          )}
        </div>
      </fieldset>

      {errors.length > 0 && (
        <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
          <p className="font-medium text-foreground">{errors[0]}</p>
          {errors.length > 1 && (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
              {errors.slice(1).map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <Button type="submit" size="lg" disabled={!canSubmit}>
        {busy ? "Working…" : whenLabels[when]}
      </Button>
    </form>
  );
}
