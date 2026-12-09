"use client";
import { useCallback, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getProjectBoard, listProjects } from "@/client/project-tracker";
import { EMPTY_BOARD, type BoardData, type Project } from "@/shared/project-tracker/model";

const EMPTY_PROJECTS: Project[] = [];

export type Mutate = (operation: () => Promise<unknown>) => Promise<void>;
export type EnqueueOptimistic = <T = unknown>(
  updater: (current: BoardData) => BoardData,
  operation: () => Promise<T>,
  reconcile?: (result: T, current: BoardData) => BoardData,
) => Promise<T>;

export interface ProjectsBootstrapPayload {
  projects: Project[];
  selectedId: string;
  board: BoardData;
}

export function useProjectWorkspace(initialData?: ProjectsBootstrapPayload) {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState(initialData?.selectedId ?? "");
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const lock = useRef(false);
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const pendingCountRef = useRef(0);

  const projectsQuery = useQuery({
    queryKey: ["projects", "list"],
    queryFn: async ({ signal }) => {
      const rows = await listProjects(signal);
      return rows.sort(
        (a, b) => Number(b.starred) - Number(a.starred) || a.title.localeCompare(b.title),
      );
    },
    initialData: initialData?.projects,
  });

  const projects = projectsQuery.data ?? EMPTY_PROJECTS;

  const activeSelectedId = projects.some((row) => row.id === selectedId)
    ? selectedId
    : (projects.find((row) => !row.archivedAt)?.id ?? projects[0]?.id ?? "");

  const boardQuery = useQuery({
    queryKey: ["projects", "board", activeSelectedId],
    queryFn: ({ signal }) => getProjectBoard(activeSelectedId, signal),
    enabled: Boolean(activeSelectedId),
    initialData:
      initialData && activeSelectedId === initialData.selectedId ? initialData.board : undefined,
  });

  const applyOptimisticBoard = useCallback(
    (updater: (current: BoardData) => BoardData) => {
      if (!activeSelectedId) return;
      queryClient.setQueryData<BoardData>(["projects", "board", activeSelectedId], (current) =>
        current ? updater(current) : current,
      );
    },
    [activeSelectedId, queryClient],
  );

  const enqueueOptimistic: EnqueueOptimistic = useCallback(
    <T,>(
      updater: (current: BoardData) => BoardData,
      operation: () => Promise<T>,
      reconcile?: (result: T, current: BoardData) => BoardData,
    ) => {
      const targetId = activeSelectedId;
      const previous = targetId
        ? queryClient.getQueryData<BoardData>(["projects", "board", targetId])
        : undefined;
      applyOptimisticBoard(updater);
      pendingCountRef.current += 1;
      setSyncing(true);
      const task = queueRef.current
        .catch(() => {})
        .then(async () => {
          const result = await operation();
          if (targetId && reconcile) {
            queryClient.setQueryData<BoardData>(["projects", "board", targetId], (current) =>
              current ? reconcile(result, current) : current,
            );
          }
          void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
          return result;
        })
        .catch((failure: unknown) => {
          if (targetId && previous) {
            queryClient.setQueryData(["projects", "board", targetId], previous);
          } else if (targetId) {
            void queryClient.invalidateQueries({ queryKey: ["projects", "board", targetId] });
          }
          throw failure;
        })
        .finally(() => {
          pendingCountRef.current = Math.max(0, pendingCountRef.current - 1);
          if (pendingCountRef.current === 0) setSyncing(false);
        });
      queueRef.current = task.then(
        () => undefined,
        () => undefined,
      );
      return task;
    },
    [activeSelectedId, applyOptimisticBoard, queryClient],
  );

  async function mutate(operation: () => Promise<unknown>) {
    if (lock.current) throw new Error("A change is already being saved. Please wait.");
    lock.current = true;
    setBusy(true);
    try {
      await operation();
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: ["projects"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["projects"] });
  }, [queryClient]);

  const error = projectsQuery.isError
    ? projectsQuery.error instanceof Error
      ? projectsQuery.error.message
      : "Unable to load projects."
    : boardQuery.isError
      ? boardQuery.error instanceof Error
        ? boardQuery.error.message
        : "Unable to load board."
      : "";

  const loading =
    (projectsQuery.isLoading && !projectsQuery.data) ||
    (Boolean(activeSelectedId) && boardQuery.isLoading && !boardQuery.data);

  return {
    projects,
    selectedId: activeSelectedId,
    select: setSelectedId,
    board: boardQuery.data ?? EMPTY_BOARD,
    mutate,
    enqueueOptimistic,
    busy,
    syncing,
    error,
    loading,
    refresh,
  };
}
