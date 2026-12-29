import { useCallback, useEffect, useRef, useState } from "react";

import { listAnalyses } from "@/src/services/analysis";
import { getErrorMessage } from "@/src/services/api";
import type { Analysis } from "@/src/types/analysis";

function merge(current: Analysis[], added: Analysis[]) {
  // A new analysis shifts the pages, so a row can come back on the next one.
  const known = new Set(current.map((analysis) => analysis.id));
  return [...current, ...added.filter(({ id }) => !known.has(id))];
}

export function useHistory() {
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<{ message: string; page: number } | null>(
    null,
  );
  const [refreshing, setRefreshing] = useState(false);
  const busy = useRef(false);

  const load = useCallback((nextPage: number) => {
    if (busy.current) return Promise.resolve();
    busy.current = true;
    return listAnalyses(nextPage)
      .then((result) => {
        setAnalyses((current) =>
          merge(nextPage === 1 ? [] : current, result.analyses),
        );
        setPage(nextPage);
        setHasMore(result.hasMore);
        setError(null);
      })
      .catch((reason) =>
        setError({ message: getErrorMessage(reason), page: nextPage }),
      )
      .finally(() => {
        busy.current = false;
      });
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  const loadMore = useCallback(() => {
    if (page > 0 && hasMore) load(page + 1);
  }, [load, page, hasMore]);

  const retry = useCallback(() => {
    if (!error) return;
    setError(null);
    load(error.page);
  }, [load, error]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load(1);
    setRefreshing(false);
  }, [load]);

  return {
    analyses,
    error: error?.message,
    hasMore,
    isLoading: page === 0 && !error,
    refreshing,
    loadMore,
    refresh,
    retry,
  };
}
