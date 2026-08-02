"use client";

import { useMemo, useState } from "react";

export interface UseDataTableOptions<T> {
  /** Keys whose string values are matched against the search query */
  searchKeys?: (keyof T)[];
  initialSort?: { key: keyof T; direction: "asc" | "desc" };
  pageSize?: number;
}

export interface UseDataTableResult<T> {
  rows: T[];
  search: string;
  setSearch: (value: string) => void;
  sortKey: keyof T | null;
  sortDirection: "asc" | "desc";
  toggleSort: (key: keyof T) => void;
  page: number;
  setPage: (page: number) => void;
  pageCount: number;
  filteredTotal: number;
}

/**
 * Client-side search + sort + pagination for company-scale tables
 * (tens/hundreds of rows — server pagination would be overkill here).
 */
export function useDataTable<T extends object>(
  data: T[],
  {
    searchKeys = [],
    initialSort,
    pageSize = 10,
  }: UseDataTableOptions<T> = {}
): UseDataTableResult<T> {
  const [search, setSearchRaw] = useState("");
  const [sortKey, setSortKey] = useState<keyof T | null>(
    initialSort?.key ?? null
  );
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">(
    initialSort?.direction ?? "asc"
  );
  const [page, setPage] = useState(1);

  const setSearch = (value: string) => {
    setSearchRaw(value);
    setPage(1);
  };

  const toggleSort = (key: keyof T) => {
    if (sortKey === key) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
    setPage(1);
  };

  const filtered = useMemo(() => {
    if (!search.trim() || searchKeys.length === 0) return data;
    const q = search.trim().toLowerCase();
    return data.filter((row) =>
      searchKeys.some((key) =>
        String(row[key] ?? "")
          .toLowerCase()
          .includes(q)
      )
    );
  }, [data, search, searchKeys]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const dir = sortDirection === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === "number" && typeof bv === "number") {
        return (av - bv) * dir;
      }
      return String(av).localeCompare(String(bv), "it", {
        sensitivity: "base",
        numeric: true,
      }) * dir;
    });
  }, [filtered, sortKey, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const rows = useMemo(
    () => sorted.slice((safePage - 1) * pageSize, safePage * pageSize),
    [sorted, safePage, pageSize]
  );

  return {
    rows,
    search,
    setSearch,
    sortKey,
    sortDirection,
    toggleSort,
    page: safePage,
    setPage,
    pageCount,
    filteredTotal: sorted.length,
  };
}
