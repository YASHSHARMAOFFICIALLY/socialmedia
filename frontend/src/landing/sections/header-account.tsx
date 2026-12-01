"use client";

import Link from "next/link";
import { useState } from "react";
import { signOut, useSignedInUser } from "@/lib/session";
import { signupLabel } from "../content";

const navLink =
  "inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-medium opacity-90 " +
  "transition-opacity hover:opacity-100";
const navCta =
  "site-nav-cta inline-flex min-h-11 shrink-0 items-center rounded-full px-5 text-sm font-semibold " +
  "transition-transform duration-150 hover:-translate-y-px";

// Right side of the header. Signed-out links are also what renders before the session is known.
// ponytail: signed-in visitors see them for a moment; a cookie hint would remove the flash.
export function HeaderAccount() {
  const user = useSignedInUser();
  const [failed, setFailed] = useState(false);

  if (!user) {
    return (
      <>
        <Link href="/login" className={`ml-auto lg:ml-0 ${navLink}`}>
          Log in
        </Link>
        <Link href="/signup" className={navCta}>
          {signupLabel}
        </Link>
      </>
    );
  }

  async function logOut() {
    setFailed(false);
    const signedOut = await signOut();
    setFailed(!signedOut);
  }

  return (
    <>
      <span className="ml-auto hidden max-w-40 truncate px-2 text-sm font-medium sm:inline lg:ml-0">
        {user.label}
      </span>
      <button type="button" onClick={logOut} className={`ml-auto sm:ml-0 ${navCta}`}>
        {failed ? "Try log out again" : "Log out"}
      </button>
    </>
  );
}
