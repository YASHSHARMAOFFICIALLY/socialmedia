import { cn } from "@/lib/utils";
import { formatPrice, plans } from "./pricing";

// All four plans at a glance, dollars and rupees side by side, server-rendered so the prices are in the
// HTML without JavaScript (crawlers and AI answers read rupees here) and nobody has to find a toggle.
export function PlanPrices({ className }: { className?: string }) {
  return (
    <ul className={cn("divide-y divide-line border-y border-line", className)}>
      {plans.map((plan) => (
        <li key={plan.key} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
          <div>
            <p className="text-base font-semibold text-ink">{plan.name}</p>
            <p className="text-sm text-muted">{plan.forWho}</p>
          </div>
          <p className="text-base text-ink tabular-nums">
            {plan.monthly.intl === 0 ? (
              "Free"
            ) : (
              <>
                {formatPrice(plan.monthly.intl, "intl")}
                <span className="text-muted"> or </span>
                {formatPrice(plan.monthly.india, "india")}
                <span className="text-muted"> in India, a month</span>
              </>
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}
