"use client";

import { BlurFade } from "@/components/ui/blur-fade";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { plans as sitePlans, trialDays } from "@/landing/pricing";
import { cn } from "@/lib/utils";
import { ApiError, send, useApi } from "./api";
import { useWorkspaces } from "./workspace";
import { ErrorState, LoadingRows } from "./states";

// Plan, usage and checkout for the current workspace. Prices and limits come from the API (what Dodo
// charges); only the one-line "who it's for" comes from the landing's pricing.ts.

type Feature = { feature: string; kind: string; limit: number | null; used: number | null };

type Overview = {
  plan: { key: string; name: string };
  subscription: {
    status: string;
    currency: string;
    interval: string;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
  } | null;
  features: Feature[];
};

type Price = { currency: "INR" | "USD"; interval: "month" | "year"; amountMinor: number };
type PlanInfo = { key: string; name: string; prices: Price[]; entitlements: Record<string, { limit: number | null }> };

type Currency = Price["currency"];
type Interval = Price["interval"];

const featureLabels: Record<string, string> = {
  connected_accounts: "Social accounts",
  posts_per_month: "Posts this month",
  mcp_posts_per_month: "AI posts this month",
  seats: "People",
};

const statusLabels: Record<string, string> = {
  trialing: "Free trial",
  active: "Active",
  past_due: "Payment failed",
  canceled: "Cancelled",
  incomplete: "Checkout not finished",
};

const day = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "long", year: "numeric" });

// India pays in rupees (Dodo's localized price); everyone else in dollars.
const indianZone = /^Asia\/(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone);

function money(price: Price): string {
  const locale = price.currency === "INR" ? "en-IN" : "en-US";
  const format = new Intl.NumberFormat(locale, { style: "currency", currency: price.currency, maximumFractionDigits: 0 });
  return format.format(price.amountMinor / 100);
}

const count = new Intl.NumberFormat(undefined);
const limitText = (limit: number | null | undefined) => (limit == null ? "Unlimited" : count.format(limit));

const errorText = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Try again.");

export function BillingPage() {
  const { current } = useWorkspaces();
  const base = current ? `/workspaces/${current.id}/billing` : null;
  const overview = useApi<Overview>(base);
  const plans = useApi<PlanInfo[]>("/billing/plans");

  const error = overview.error ?? plans.error;
  const retry = () => {
    void overview.mutate();
    void plans.mutate();
  };

  return (
    <div className="max-w-5xl">
      <BlurFade>
        <h1 className="font-heading text-4xl text-foreground">Plan and billing</h1>
      </BlurFade>
      <div className="mt-6">
        {error ? (
          <ErrorState what="your plan" error={error} retry={retry} />
        ) : !overview.data || !plans.data || !base ? (
          <LoadingRows label="Loading your plan" rows={3} />
        ) : (
          <Billing base={base} overview={overview.data} plans={plans.data} onChange={() => void overview.mutate()} />
        )}
      </div>
    </div>
  );
}

type BillingProps = { base: string; overview: Overview; plans: PlanInfo[]; onChange: () => void };

function Billing({ base, overview, plans, onChange }: BillingProps) {
  const sub = overview.subscription;
  const paying = sub !== null && sub.status !== "canceled" && sub.status !== "incomplete";
  return (
    <div className="space-y-10">
      <CurrentPlan base={base} overview={overview} paying={paying} onChange={onChange} />
      <Usage features={overview.features} />
      <PlanPicker base={base} plans={plans} currentKey={overview.plan.key} paying={paying} />
    </div>
  );
}

function CurrentPlan({ base, overview, paying, onChange }: { base: string; overview: Overview; paying: boolean; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sub = overview.subscription;

  async function openPortal() {
    setBusy(true);
    setError(null);
    try {
      const { url } = await send<{ url: string }>("POST", `${base}/portal`);
      window.location.assign(url);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      await send("POST", `${base}/cancel`);
      setConfirming(false);
      onChange();
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  }

  const periodEnd = sub?.currentPeriodEnd ? day.format(new Date(sub.currentPeriodEnd)) : null;
  let renewal: string | null = null;
  if (sub && periodEnd) {
    renewal = sub.cancelAtPeriodEnd ? `Ends on ${periodEnd}, then moves to Free.` : `Renews on ${periodEnd}.`;
    if (sub.status === "trialing") {
      renewal = sub.cancelAtPeriodEnd ? `Trial ends on ${periodEnd}; you won't be charged.` : `Trial ends on ${periodEnd}, then the first payment is taken.`;
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardDescription>Current plan</CardDescription>
        <CardTitle className="flex items-center gap-2 font-sans text-2xl font-semibold">
          {overview.plan.name}
          {sub && (
            <Badge variant={sub.status === "past_due" ? "destructive" : "secondary"}>
              {statusLabels[sub.status] ?? sub.status}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1 text-muted-foreground">
        {renewal && <p>{renewal}</p>}
        {sub?.status === "past_due" && (
          <p className="text-destructive">Your last payment didn&apos;t go through. Update your card to keep posting.</p>
        )}
        {!paying && <p>Pick a plan below. Every paid plan starts with a {trialDays}-day free trial.</p>}
        {error && <p role="alert" className="text-destructive">{error}</p>}
      </CardContent>
      {paying && (
        <CardFooter className="flex-wrap gap-2">
          <Button size="lg" disabled={busy} onClick={openPortal}>
            Update card or see invoices
          </Button>
          {!sub?.cancelAtPeriodEnd && (confirming ? (
            <>
              <Button variant="destructive" size="lg" disabled={busy} onClick={cancel}>
                Cancel at period end
              </Button>
              <Button variant="outline" size="lg" disabled={busy} onClick={() => setConfirming(false)}>
                Keep my plan
              </Button>
            </>
          ) : (
            <Button variant="outline" size="lg" disabled={busy} onClick={() => setConfirming(true)}>
              Cancel plan
            </Button>
          ))}
        </CardFooter>
      )}
    </Card>
  );
}

function Usage({ features }: { features: Feature[] }) {
  const shown = features.filter((f) => f.feature in featureLabels && f.limit !== null && f.used !== null);
  if (shown.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="usage-title">
      <h2 id="usage-title" className="text-lg font-semibold text-foreground">Usage</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {shown.map((f) => {
          const used = f.used ?? 0;
          const limit = f.limit ?? 0;
          // At the limit is normal (1 of 1 people); only going over it is a problem.
          const full = used >= limit;
          const over = used > limit;
          const share = limit === 0 ? 1 : Math.min(1, used / limit);
          return (
            <Card key={f.feature} size="sm">
              <CardHeader>
                <CardDescription>{featureLabels[f.feature]}</CardDescription>
                <CardTitle className="font-sans text-xl font-semibold tabular-nums">
                  {count.format(used)} <span className="text-base font-normal text-muted-foreground">of {count.format(limit)}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  role="meter"
                  aria-label={featureLabels[f.feature]}
                  aria-valuemin={0}
                  aria-valuemax={limit}
                  aria-valuenow={used}
                  className="h-1.5 overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className={cn("h-full rounded-full", over ? "bg-destructive" : "bg-foreground")}
                    style={{ width: `${share * 100}%` }}
                  />
                </div>
                {over && <p className="mt-2 text-xs text-destructive">Over your plan&apos;s limit. Upgrade or remove some.</p>}
                {full && !over && <p className="mt-2 text-xs text-muted-foreground">All used. Upgrade for more.</p>}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

type PickerProps = { base: string; plans: PlanInfo[]; currentKey: string; paying: boolean };

function PlanPicker({ base, plans, currentKey, paying }: PickerProps) {
  // Set when the visitor picked a plan on /pricing before signing up (/dashboard/billing?plan=pro&interval=year).
  const params = useSearchParams();
  const wanted = paying ? null : params.get("plan");
  const [currency, setCurrency] = useState<Currency>(indianZone ? "INR" : "USD");
  const [interval, setBillingInterval] = useState<Interval>(params.get("interval") === "year" ? "year" : "month");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const paid = plans.filter((p) => p.prices.length > 0);

  async function choose(plan: string) {
    setBusy(plan);
    setError(null);
    try {
      const body = { plan, currency, interval };
      const { checkoutUrl } = await send<{ checkoutUrl: string }>("POST", `${base}/checkout`, body);
      window.location.assign(checkoutUrl);
    } catch (e) {
      setError(errorText(e));
      setBusy(null);
    }
  }

  return (
    <section aria-labelledby="plans-title">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="plans-title" className="text-lg font-semibold text-foreground">{paying ? "Change plan" : "Plans"}</h2>
        <div className="ml-auto flex flex-wrap gap-2">
          <Toggle
            label="Billing period"
            value={interval}
            options={[["month", "Monthly"], ["year", "Yearly, 2 months free"]]}
            onChange={setBillingInterval}
          />
          <Toggle
            label="Currency"
            value={currency}
            options={[["INR", "₹ India"], ["USD", "$ Outside India"]]}
            onChange={setCurrency}
          />
        </div>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {paid.map((plan) => {
          const price = plan.prices.find((p) => p.currency === currency && p.interval === interval);
          const isCurrent = plan.key === currentKey;
          const isWanted = plan.key === wanted;
          const forWho = sitePlans.find((p) => p.key === plan.key)?.forWho;
          return (
            <Card key={plan.key} className={cn((isCurrent || isWanted) && "ring-2 ring-foreground")}>
              <CardHeader>
                <CardTitle className="font-sans text-base font-semibold">{plan.name}</CardTitle>
                {forWho && <CardDescription>{forWho}</CardDescription>}
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-3xl font-semibold text-foreground tabular-nums">
                  {price ? money(price) : "--"}
                  <span className="text-sm font-normal text-muted-foreground">/{interval === "month" ? "month" : "year"}</span>
                </p>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>{limitText(plan.entitlements.connected_accounts?.limit)} social accounts</li>
                  <li>{limitText(plan.entitlements.posts_per_month?.limit)} posts a month</li>
                  <li>{limitText(plan.entitlements.seats?.limit)} people</li>
                </ul>
              </CardContent>
              <CardFooter className="mt-auto">
                <Button
                  size="lg"
                  className="w-full"
                  variant={isCurrent ? "outline" : "default"}
                  disabled={!price || busy !== null || (isCurrent && paying)}
                  onClick={() => void choose(plan.key)}
                >
                  {isCurrent && paying ? "Your plan" : busy === plan.key ? "Opening checkout…" : isWanted ? `Start ${trialDays}-day trial` : `Choose ${plan.name}`}
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        Payments are handled by Dodo Payments. You can cancel any time from this page.
      </p>
    </section>
  );
}

type ToggleProps<T extends string> = {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
};

function Toggle<T extends string>({ label, value, options, onChange }: ToggleProps<T>) {
  return (
    <ButtonGroup aria-label={label}>
      {options.map(([key, text]) => (
        <Button
          key={key}
          variant={value === key ? "secondary" : "outline"}
          size="lg"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
        >
          {text}
        </Button>
      ))}
    </ButtonGroup>
  );
}
