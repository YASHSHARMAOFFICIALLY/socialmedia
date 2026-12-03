import type { CSSProperties } from "react";
import { platforms } from "../content";
import { comingSoon, comingSoonNote } from "../seo-pages";
import { networkLogos } from "./network-logos";

// The eleven networks as white app-icon tiles (Sheltered style): "lands everywhere", shown.
// One quiet row under the button at every width (wraps to 6 + 5 on phones), all eleven including
// Telegram, so the count on screen matches "11 networks". Animation: landing.css `.network-tile`.
//
// Storyboard (ms after load): first tile at 900, then one every 55ms, last settles ~1900.
const TIMING = { first: 900, stagger: 55 } as const;

const tileClass =
  "network-tile grid place-items-center bg-white/95 shadow-[0_4px_14px_rgb(4_40_90/0.16),inset_0_0_0_1px_rgb(0_0_0/0.04)] transition-transform duration-200 ease-out hover:-translate-y-0.5";

function Tile({ name, index, from }: { name: string; index: number; from: string }) {
  const label = comingSoon.includes(name) ? `${name} (coming soon)` : name;
  return (
    <li
      title={label}
      className={`${tileClass} size-11 rounded-[13px] sm:size-14 sm:rounded-[16px]`}
      style={{ animationDelay: `${TIMING.first + index * TIMING.stagger}ms`, "--tile-from": from } as CSSProperties}
    >
      <svg viewBox="0 0 24 24" className="size-6 sm:size-7" role="img" aria-label={label}>
        <path d={networkLogos[name].path} fill={networkLogos[name].color} />
      </svg>
    </li>
  );
}

function InstagramGradient() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <defs>
        <linearGradient id="ig-gradient" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#FEDA75" />
          <stop offset="0.35" stopColor="#FA7E1E" />
          <stop offset="0.6" stopColor="#D62976" />
          <stop offset="1" stopColor="#4F5BD5" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// One row under the button, every width.
export function NetworkRow() {
  return (
    <>
      <InstagramGradient />
      <ul role="list" aria-label="Posts to" className="mx-auto mt-8 flex max-w-[20rem] flex-wrap justify-center gap-2 sm:max-w-none sm:gap-3">
        {platforms.map((name, i) => (
          <Tile key={name} name={name} index={i} from="0 18px" />
        ))}
      </ul>
      <p className="mx-auto mt-3 w-fit rounded-full bg-white/95 px-3 py-1 text-sm text-ink">
        {comingSoonNote}
      </p>
    </>
  );
}
