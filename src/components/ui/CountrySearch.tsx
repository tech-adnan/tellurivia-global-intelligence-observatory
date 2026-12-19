"use client";
import { useId, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { Entity } from "@/lib/data/schemas";

/** Normalise for accent-insensitive matching. */
const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function searchEntities(entities: Entity[], q: string, limit = 8): Entity[] {
  const n = norm(q.trim());
  if (!n) return [];
  const scored: [number, Entity][] = [];
  for (const e of entities) {
    if (e.kind === "aggregate") continue;
    const name = norm(e.name);
    let score = -1;
    if (name === n || e.iso3?.toLowerCase() === n) score = 100;
    else if (name.startsWith(n)) score = 80;
    else if (e.iso3?.toLowerCase().startsWith(n) || e.iso2?.toLowerCase() === n) score = 70;
    else if (name.includes(n)) score = 50;
    else if (e.aliases.some((a) => norm(a).includes(n))) score = 30;
    if (score >= 0) scored.push([score, e]);
  }
  return scored.sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name)).slice(0, limit).map((s) => s[1]);
}

/**
 * Accessible combobox (WAI-ARIA 1.2 pattern) for country search. Includes small states and
 * territories without pickable geometry, so every entity can be selected by keyboard.
 */
export function CountrySearch({ entities, onSelect, label = "Search countries", placeholder = "Search a country or territory…", id, inputRef, compact = false }: { entities: Entity[]; onSelect: (e: Entity) => void; label?: string; placeholder?: string; id?: string; inputRef?: React.Ref<HTMLInputElement>; compact?: boolean }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const uid = useId();
  const listId = `${uid}-list`;
  const results = useMemo(() => searchEntities(entities, q), [entities, q]);
  const localRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(inputRef, () => localRef.current as HTMLInputElement, []);

  const choose = (e: Entity) => {
    onSelect(e);
    setQ("");
    setOpen(false);
  };

  return (
    <div className="relative">
      <label htmlFor={id ?? `${uid}-input`} className={compact ? "sr-only" : "label"}>
        {label}
      </label>
      <input
        ref={localRef}
        id={id ?? `${uid}-input`}
        type="search"
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && results[active] ? `${uid}-opt-${active}` : undefined}
        autoComplete="off"
        className="field"
        placeholder={placeholder}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => q && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((a) => Math.min(results.length - 1, a + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(0, a - 1));
          } else if (e.key === "Enter" && results[active]) {
            e.preventDefault();
            choose(results[active]);
          } else if (e.key === "Escape") setOpen(false);
        }}
      />
      <ul id={listId} role="listbox" aria-label="Matching countries" hidden={!open || !results.length} className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-md border border-line-strong bg-overlay py-1 shadow-xl">
        {results.map((e, i) => (
          <li
            key={e.id}
            id={`${uid}-opt-${i}`}
            role="option"
            aria-selected={i === active}
            className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm text-ink-2 aria-selected:bg-raised aria-selected:text-ink"
            onMouseDown={(ev) => ev.preventDefault()}
            onMouseEnter={() => setActive(i)}
            onClick={() => choose(e)}
          >
            <span>{e.name}</span>
            <span className="tabular text-xs text-ink-3">{e.iso3 ?? "—"}</span>
          </li>
        ))}
      </ul>
      {open && q && !results.length && <p className="mt-1 text-xs text-ink-3">No matching country or territory.</p>}
    </div>
  );
}
