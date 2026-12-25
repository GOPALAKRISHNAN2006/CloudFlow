import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useGlobalSearch } from "@/hooks/useGlobalSearch";
import { useAuth } from "@/hooks/useAuth";
import type { SearchResult } from "@/types/search.types";

export function GlobalSearch() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const { data, isLoading, isError } = useGlobalSearch({ query, pageSize: 8 });
  const items = data?.items ?? [];
  const recentKey = `cloudflow:recent-searches:${user?.id ?? "anonymous"}`;

  useEffect(() => {
    try {
      setRecent(JSON.parse(localStorage.getItem(recentKey) ?? "[]"));
    } catch {
      setRecent([]);
    }
  }, [recentKey]);

  const remember = (value: string) => {
    const normalized = value.trim();
    if (!normalized) return;
    const next = [normalized, ...recent.filter((item) => item !== normalized)].slice(0, 8);
    setRecent(next);
    localStorage.setItem(recentKey, JSON.stringify(next));
  };

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 0);
  }, [open]);

  useEffect(() => setSelected(0), [query]);

  const openResult = (result: SearchResult) => {
    remember(query);
    setOpen(false);
    setQuery("");
    navigate(result.url);
  };

  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(true)} aria-label="Open global search" className="hidden h-9 w-64 items-center gap-2 rounded-md border border-surface-border bg-surface-subtle/60 px-3 text-xs text-ink-muted md:flex lg:w-72">
        <Search className="h-4 w-4" /> Search <kbd className="ml-auto rounded border border-surface-border px-1.5 py-0.5 font-mono text-[10px]">Ctrl K</kbd>
      </button>
      <button type="button" onClick={() => setOpen(true)} aria-label="Open global search" className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-surface-border md:hidden"><Search className="h-4 w-4" /></button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 pt-[12vh]" onMouseDown={() => setOpen(false)}>
          <div className="w-[min(680px,calc(100%-2rem))] rounded-xl border border-surface-border bg-surface-card shadow-xl" onMouseDown={(event) => event.stopPropagation()}>
            <div className="flex items-center gap-2 border-b border-surface-border px-4">
              <Search className="h-4 w-4 text-ink-muted" />
              <input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search projects, tasks, incidents..." className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none"
                onKeyDown={(event) => {
                  if (event.key === "Escape") setOpen(false);
                  if (event.key === "ArrowDown") { event.preventDefault(); setSelected((v) => Math.min(v + 1, items.length - 1)); }
                  if (event.key === "ArrowUp") { event.preventDefault(); setSelected((v) => Math.max(v - 1, 0)); }
                  if (event.key === "Enter" && items[selected]) openResult(items[selected]);
                }}
              />
              {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X className="h-4 w-4" /></button>}
            </div>
            <div className="max-h-[420px] overflow-y-auto p-2">
              {!query && (
                <div className="p-2">
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase text-ink-muted">Recent searches</p>
                  {recent.map((item) => <button key={item} type="button" onClick={() => setQuery(item)} className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-surface-subtle">{item}</button>)}
                  {recent.length === 0 && <p className="p-2 text-sm text-ink-muted">Start typing to search CloudFlow.</p>}
                  <button type="button" onClick={() => { setRecent([]); localStorage.removeItem(recentKey); }} className="mt-2 px-2 text-xs text-ink-muted">Clear history</button>
                </div>
              )}
              {isLoading && <p className="p-4 text-sm text-ink-muted">Searching...</p>}
              {isError && <p className="p-4 text-sm text-red-600">Search could not be completed.</p>}
              {query && !isLoading && items.length === 0 && <p className="p-4 text-sm text-ink-muted">No results found.</p>}
              {items.map((result, index) => (
                <button type="button" key={result.id} onMouseEnter={() => setSelected(index)} onClick={() => openResult(result)} className={`flex w-full items-start gap-3 rounded-md px-3 py-2 text-left ${selected === index ? "bg-brand-50" : "hover:bg-surface-subtle"}`}>
                  <span className="mt-0.5 rounded bg-surface-subtle px-1.5 py-0.5 text-[10px] font-semibold">{result.entityType}</span>
                  <span className="min-w-0"><span className="block truncate text-sm font-medium">{result.title}</span><span className="block truncate text-xs text-ink-muted">{result.description}</span></span>
                </button>
              ))}
              {items.length > 0 && <button type="button" onClick={() => { remember(query); setOpen(false); navigate(`/search?q=${encodeURIComponent(query)}`); }} className="mt-1 w-full rounded-md p-2 text-xs font-medium text-brand-600 hover:bg-surface-subtle">View all results</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
