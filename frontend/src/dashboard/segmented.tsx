"use client";

import { Tabs, TabsList, TabsTab } from "@/components/animate-ui/components/base/tabs";

// A segmented control: Animate UI's Base UI tabs (sliding highlight) without panels.
// Keyboard: arrow keys move between options, as with any tab list.

type SegmentedProps<T extends string> = {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
};

export function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as T)}>
      <TabsList aria-label={label} activateOnFocus className="h-10">
        {options.map(([key, text]) => (
          <TabsTab key={key} value={key} className="px-3">
            {text}
          </TabsTab>
        ))}
      </TabsList>
    </Tabs>
  );
}
