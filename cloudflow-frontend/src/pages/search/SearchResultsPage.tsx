import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { useGlobalSearch } from "@/hooks/useGlobalSearch";
import { searchUrlQuerySchema } from "@/schemas/search.schema";
import type { SearchEntityType } from "@/types/search.types";

const entityTypes: SearchEntityType[] = ["PROJECT", "TASK", "INCIDENT", "USER", "TEAM", "FILE", "WORKFLOW"];

export function SearchResultsPage() {
  const [params, setParams] = useSearchParams();
  const rawQuery = params.get("q") ?? "";
  const query = searchUrlQuerySchema.parse(rawQuery);
  const [sort, setSort] = useState<"relevance" | "updated">("relevance");
  const [type, setType] = useState<SearchEntityType | "ALL">((params.get("type") as SearchEntityType) || "ALL");
  const searchParams = useMemo(() => ({ query, pageSize: 50, sort, filters: type === "ALL" ? undefined : { entityTypes: [type] } }), [query, sort, type]);
  const { data, isLoading, isError } = useGlobalSearch(searchParams);

  const updateType = (next: SearchEntityType | "ALL") => {
    setType(next);
    const nextParams = new URLSearchParams(params);
    if (next === "ALL") nextParams.delete("type"); else nextParams.set("type", next);
    setParams(nextParams);
  };

  return (
    <DashboardLayout breadcrumbs={[{ label: "Search", href: "/search" }]}>
      <div className="space-y-5">
        <form onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); const next = new URLSearchParams(params); next.set("q", String(form.get("q") ?? "")); setParams(next); }}>
          <input name="q" defaultValue={query} className="h-11 w-full rounded-md border border-surface-border bg-surface-card px-4 text-sm" placeholder="Search CloudFlow" />
        </form>
        <div className="flex flex-wrap items-center gap-2">
          {(["ALL", ...entityTypes] as const).map((item) => <button key={item} type="button" onClick={() => updateType(item)} className={`rounded-md border px-3 py-1.5 text-xs ${type === item ? "border-brand-500 bg-brand-50 text-brand-700" : "border-surface-border"}`}>{item}</button>)}
          <select value={sort} onChange={(event) => setSort(event.target.value as "relevance" | "updated")} className="ml-auto rounded-md border border-surface-border bg-surface-card px-2 py-1.5 text-xs"><option value="relevance">Relevance</option><option value="updated">Recently updated</option></select>
        </div>
        {isLoading && <p className="text-sm text-ink-muted">Searching...</p>}
        {isError && <p className="text-sm text-red-600">Search could not be completed.</p>}
        {!isLoading && data && data.items.length === 0 && <p className="rounded-md border border-surface-border p-6 text-sm text-ink-muted">No results found.</p>}
        <div className="space-y-2">
          {data?.items.map((result) => (
            <Link key={result.id} to={result.url} className="block rounded-md border border-surface-border bg-surface-card p-4 hover:border-brand-300">
              <span className="text-[10px] font-semibold text-ink-muted">{result.entityType}</span>
              <h2 className="text-sm font-semibold">{result.title}</h2>
              <p className="truncate text-xs text-ink-muted">{result.description}</p>
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
