"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { listProjects, loadBoard } from "@/client/project-tracker";
import { EMPTY_BOARD, type BoardData, type Project } from "@/shared/project-tracker/model";

export type Mutate = (operation: () => Promise<unknown>) => Promise<void>;

export function useProjectWorkspace() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [revision, setRevision] = useState(0);
  const [projectRevision, setProjectRevision] = useState(-1);
  const [snapshot, setSnapshot] = useState<{
    id: string;
    revision: number;
    board: BoardData;
  } | null>(null);
  const [projectError, setProjectError] = useState("");
  const [boardError, setBoardError] = useState<{
    id: string;
    revision: number;
    message: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const lock = useRef(false);
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const pendingCountRef = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    listProjects(controller.signal)
      .then((rows) => {
        if (controller.signal.aborted) return;
        setProjects(
          rows.sort(
            (a, b) => Number(b.starred) - Number(a.starred) || a.title.localeCompare(b.title),
          ),
        );
        setSelectedId((current) =>
          rows.some((row) => row.id === current)
            ? current
            : (rows.find((row) => !row.archivedAt)?.id ?? rows[0]?.id ?? ""),
        );
        setProjectRevision(revision);
        setProjectError("");
      })
      .catch((failure: Error) => {
        if (!controller.signal.aborted) setProjectError(failure.message);
      });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    loadBoard(selectedId, controller.signal)
      .then((board) => {
        if (controller.signal.aborted) return;
        setSnapshot({ id: selectedId, revision, board });
        setBoardError(null);
      })
      .catch((failure: Error) => {
        if (!controller.signal.aborted)
          setBoardError({ id: selectedId, revision, message: failure.message });
      });
    return () => controller.abort();
  }, [selectedId, revision]);

  const applyOptimisticBoard = useCallback(
    (updater: (current: BoardData) => BoardData) => {
      setSnapshot((current) => {
        if (!current || current.id !== selectedId) return current;
        return { ...current, board: updater(current.board) };
      });
    },
    [selectedId],
  );

  const enqueueOptimistic = useCallback(
    (updater: (current: BoardData) => BoardData, operation: () => Promise<unknown>) => {
      applyOptimisticBoard(updater);
      pendingCountRef.current += 1;
      setSyncing(true);
      const task = queueRef.current
        .catch(() => {})
        .then(async () => {
          await operation();
        })
        .catch((failure: unknown) => {
          setRevision((value) => value + 1);
          throw failure;
        })
        .finally(() => {
          pendingCountRef.current = Math.max(0, pendingCountRef.current - 1);
          if (pendingCountRef.current === 0) setSyncing(false);
        });
      queueRef.current = task.catch(() => {});
      return task;
    },
    [applyOptimisticBoard],
  );

  async function mutate(operation: () => Promise<unknown>) {
    if (lock.current) throw new Error("A change is already being saved. Please wait.");
    lock.current = true;
    setBusy(true);
    try {
      await operation();
      setRevision((value) => value + 1);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  const board = snapshot?.id === selectedId ? snapshot.board : EMPTY_BOARD;
  return {
    projects,
    selectedId,
    select: setSelectedId,
    board,
    mutate,
    enqueueOptimistic,
    busy,
    syncing,
    error:
      projectError ||
      (boardError?.id === selectedId && boardError.revision === revision ? boardError.message : ""),
    loading:
      projectRevision !== revision ||
      Boolean(selectedId && (snapshot?.id !== selectedId || snapshot.revision !== revision)),
    refresh: () => setRevision((value) => value + 1),
  };
}
