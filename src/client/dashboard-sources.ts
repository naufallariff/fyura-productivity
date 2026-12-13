"use client";

import { useQuery } from "@tanstack/react-query";
import { getFinanceBootstrapClient } from "@/client/finance";
import { getNotesBootstrapClient } from "@/client/notes";
import { getWeeklyBootstrap } from "@/client/weekly-scheduler";
import { useAgendaChecks } from "@/client/use-daily-browser-state";
import { summarizeRoutine } from "@/shared/dashboard/routine";
import type { WidgetSourceData } from "@/shared/dashboard/report-data";
import type { WidgetKey } from "@/shared/dashboard/model";

export function useDashboardSources(
  base: Pick<WidgetSourceData, "timezone" | "today" | "overview" | "categories" | "jobStatuses">,
  userId: string,
  keys: readonly WidgetKey[],
) {
  const finance = useQuery({
    queryKey: ["finance", "bootstrap", "all", "all", "all"],
    queryFn: ({ signal }) => getFinanceBootstrapClient({}, signal),
    staleTime: 60_000,
    enabled: keys.includes("finance-cashflow") || keys.includes("portfolio"),
  });
  const weekly = useQuery({
    queryKey: ["weekly-scheduler", "bootstrap"],
    queryFn: ({ signal }) => getWeeklyBootstrap(signal),
    enabled: keys.includes("daily-routine"),
  });
  const notes = useQuery({
    queryKey: ["notes", "bootstrap"],
    queryFn: ({ signal }) => getNotesBootstrapClient(signal),
    enabled: keys.includes("notes"),
  });
  const state = useAgendaChecks(userId, base.timezone, keys.includes("daily-routine"));
  const source: WidgetSourceData = {
    ...base,
    finance: finance.data?.analytics,
    notes: notes.data
      ? { notes: notes.data.notes, categoryCount: notes.data.categories.length }
      : undefined,
    routine:
      weekly.data && state
        ? summarizeRoutine(weekly.data.entries, state.checks, base.today)
        : undefined,
  };
  const financeMessage = finance.isError
    ? "Finance reports unavailable."
    : finance.isPending
      ? "Loading finance…"
      : "Sync a workbook in Finance to see this report.";
  return {
    source,
    messages: {
      "finance-cashflow": financeMessage,
      portfolio: financeMessage,
      "daily-routine":
        weekly.isError || state === null ? "Agenda checks unavailable." : "Loading agenda checks…",
      notes: notes.isError ? "Notes unavailable." : "Loading notes…",
    } as Partial<Record<WidgetKey, string>>,
  };
}
