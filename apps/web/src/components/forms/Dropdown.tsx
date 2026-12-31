"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Select } from "@/components/ui/Select";

type DropdownProps = {
  name: string;
  options: readonly string[];
  placeholder: string;
  className?: string;
  "aria-label": string;
  "aria-required"?: boolean;
  "aria-invalid"?: boolean;
};

/**
 * The dropdown as a form field: a hidden <select> holds the value, so forms read, check and reset it
 * like any other field.
 */
export function Dropdown({ name, options, ...props }: DropdownProps) {
  const [value, setValue] = useState("");
  const select = useRef<HTMLSelectElement>(null);
  const items = useMemo(() => options.map((o) => ({ value: o, label: o })), [options]);

  // form.reset() after a successful send empties the select; show that here too.
  useEffect(() => {
    const form = select.current?.form;
    if (!form) return;
    const onReset = () => setValue("");
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

  return (
    <>
      <select
        ref={select}
        name={name}
        className="jp-dropdown__value"
        defaultValue=""
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => setValue(e.target.value)}
      >
        <option value="" />
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <Select
        {...props}
        value={value}
        options={items}
        anchor=".field"
        onChange={(next) => {
          if (!select.current) return;
          select.current.value = next;
          // The form checks the field on this event.
          select.current.dispatchEvent(new Event("change", { bubbles: true }));
        }}
      />
    </>
  );
}
