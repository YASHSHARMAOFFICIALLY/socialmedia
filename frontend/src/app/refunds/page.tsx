import type { Metadata } from "next";
import Link from "next/link";
import { mdAlt } from "@/lib/ai-pages";
import { shareTags } from "@/lib/seo";
import { productName as name } from "@/landing/content";
import { trialDays } from "@/landing/pricing";
import { LegalPage } from "@/landing/legal-page";

const pageTitle = `Refund and Cancellation Policy | ${name}`;
const pageDescription = `How the ${trialDays}-day free trial works on ${name}, how to cancel a paid plan, when refunds are given and how to ask for one.`;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: { canonical: "/refunds", types: mdAlt("/refunds") },
  ...shareTags(pageTitle, pageDescription, "/refunds"),
};

// Only states what pricing and the terms already promise. Change it with them.
export default function Page() {
  return (
    <LegalPage title="Refund and Cancellation Policy">
      <p>
        Payments for {name} are processed by Dodo Payments, our merchant of record. This page explains how the free
        trial, cancelling and refunds work. It is part of our <Link href="/terms">Terms of Service</Link>.
      </p>

      <h2>Free trial</h2>
      <p>
        Every paid plan starts with a {trialDays}-day free trial. Cancel before the trial ends and you are not charged.
      </p>

      <h2>Cancelling</h2>
      <p>
        You can cancel at any time from Plan and billing in the dashboard. Your plan stays active until the end of the
        period you paid for, then the workspace moves to the Free plan. Your posts and accounts are kept.
      </p>

      <h2>Refunds</h2>
      <p>
        If you were charged by mistake, for example twice for the same period or after you cancelled, tell us within 14
        days of the charge and we refund it in full to the original payment method. Refunds are issued by Dodo Payments
        and usually reach your account within 5 to 10 business days, depending on your bank.
      </p>
      <p>
        We do not give partial refunds for the unused part of a billing period, because your plan keeps working until
        that period ends.
      </p>

      <h2>How to ask</h2>
      <p>
        Reply to the payment receipt email from Dodo Payments, or contact us through the support option in the app.
        Include the email address on your account and the date of the charge.
      </p>
    </LegalPage>
  );
}
