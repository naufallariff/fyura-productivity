"use client";

import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FileSpreadsheet,
  Link2,
  RefreshCw,
  RotateCcw,
  Settings2,
  TrendingUp,
  Unlink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import {
  disconnectGoogleClient,
  getFinanceBootstrapClient,
  patchFinanceSettingsClient,
  syncFinanceClient,
  type FinanceBootstrapPayload,
} from "@/client/finance";
import { FinanceZoneA } from "./finance-zone-a";
import { FinanceZoneB } from "./finance-zone-b";
import { FinanceLedgerTable } from "./finance-ledger-table";
import "@/styles/modules/finance.css";

export function FinanceView({
  timezone,
}: {
  timezone: string;
  initialTab?: string;
  hideTabs?: boolean;
}) {
  const queryClient = useQueryClient();
  const [syncing, setSyncing] = useState(false);
  const [refreshingMarket, setRefreshingMarket] = useState(false);
  const [actionError, setActionError] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sheetInput, setSheetInput] = useState("");
  const [savingSheet, setSavingSheet] = useState(false);

  const [monthFilter, setMonthFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");
  const [walletFilter, setWalletFilter] = useState("all");

  const bootstrapQuery = useQuery({
    queryKey: ["finance", "bootstrap", monthFilter, yearFilter, walletFilter],
    queryFn: ({ signal }) =>
      getFinanceBootstrapClient(
        { month: monthFilter, year: yearFilter, wallet: walletFilter },
        signal,
      ),
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  });

  const data = bootstrapQuery.data;
  const google = data?.google;
  const analytics = data?.analytics ?? null;

  async function handleSyncNow() {
    if (syncing) return;
    setSyncing(true);
    setActionError("");
    try {
      const updated = await syncFinanceClient();
      queryClient.setQueryData<FinanceBootstrapPayload>(
        ["finance", "bootstrap", "all", "all", "all"],
        updated,
      );
      await queryClient.invalidateQueries({ queryKey: ["finance"] });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not sync spreadsheet.");
      await queryClient.invalidateQueries({ queryKey: ["finance", "bootstrap"] });
    } finally {
      setSyncing(false);
    }
  }

  async function handleRefreshMarket() {
    if (refreshingMarket) return;
    setRefreshingMarket(true);
    setActionError("");
    try {
      const updated = await getFinanceBootstrapClient({
        month: monthFilter,
        year: yearFilter,
        wallet: walletFilter,
        refreshMarket: true,
      });
      queryClient.setQueryData(
        ["finance", "bootstrap", monthFilter, yearFilter, walletFilter],
        updated,
      );
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not refresh market quotes.");
    } finally {
      setRefreshingMarket(false);
    }
  }

  async function handleSaveSheet(event: FormEvent) {
    event.preventDefault();
    if (!sheetInput.trim() || savingSheet) return;
    setSavingSheet(true);
    setActionError("");
    try {
      await patchFinanceSettingsClient(sheetInput.trim());
      setSettingsOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["finance", "bootstrap"] });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Invalid spreadsheet URL or ID.");
    } finally {
      setSavingSheet(false);
    }
  }

  async function handleDisconnectGoogle() {
    setActionError("");
    try {
      await disconnectGoogleClient();
      await queryClient.invalidateQueries({ queryKey: ["finance", "bootstrap"] });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not disconnect Google.");
    }
  }

  const lastSyncedLabel = data?.lastSyncedAt
    ? new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone,
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(data.lastSyncedAt))
    : "Not synced yet";

  const hasFilters = yearFilter !== "all" || monthFilter !== "all" || walletFilter !== "all";

  return (
    <div className="fin-hub">
      <header className="fin-hub-header">
        <div>
          <h1>Personal Finance</h1>
          <p className="fin-hub-sub">
            {google?.connected
              ? `Synced · ${lastSyncedLabel}`
              : google?.status === "needs_reconnect"
                ? "Google session expired - Reconnect to sync"
                : "Not connected to Google Sheets"}
          </p>
        </div>

        <div className="fin-topbar-actions">
          <button
            type="button"
            className="fin-top-pill"
            onClick={() => {
              setSheetInput(data?.spreadsheetId ?? "");
              setSettingsOpen(true);
            }}
          >
            <span className="fin-dot-aqua" />
            <Settings2 size={14} aria-hidden="true" />
            Sheet source
          </button>

          {analytics && (
            <button
              type="button"
              className="fin-top-pill"
              onClick={() => void handleRefreshMarket()}
              disabled={refreshingMarket}
            >
              <TrendingUp size={14} aria-hidden="true" />
              {refreshingMarket ? "Updating..." : "Refresh markets"}
            </button>
          )}

          {!google?.connected ? (
            <button
              type="button"
              className="fin-top-pill is-lime"
              onClick={() => {
                window.location.assign("/api/v1/google/connect?features=sheets&returnTo=/finance");
              }}
            >
              <Link2 size={14} aria-hidden="true" />
              {google?.status === "needs_reconnect" ? "Reconnect Google" : "Connect Google"}
            </button>
          ) : (
            <button
              type="button"
              className="fin-top-pill is-lime"
              onClick={() => void handleSyncNow()}
              disabled={syncing}
            >
              <RefreshCw size={14} aria-hidden="true" />
              {syncing ? "Syncing..." : "Sync now"}
            </button>
          )}
        </div>
      </header>

      {analytics && (
        <div className="fin-slicers" aria-label="Global period and wallet slicers">
          <Select
            id="fin-year"
            aria-label="Year filter"
            value={yearFilter}
            onValueChange={setYearFilter}
            options={[
              { value: "all", label: "All years" },
              ...analytics.filterOptions.years.map((y) => ({ value: y, label: y })),
            ]}
          />
          <Select
            id="fin-month"
            aria-label="Month filter"
            value={monthFilter}
            onValueChange={setMonthFilter}
            options={[
              { value: "all", label: "All months" },
              ...analytics.filterOptions.months.map((m) => ({ value: m, label: m })),
            ]}
          />
          <Select
            id="fin-wallet"
            aria-label="Wallet filter"
            value={walletFilter}
            onValueChange={setWalletFilter}
            options={[
              { value: "all", label: "All wallets" },
              ...analytics.filterOptions.wallets.map((w) => ({ value: w, label: w })),
            ]}
          />
          {hasFilters && (
            <button
              type="button"
              className="fin-reset-btn"
              onClick={() => {
                setYearFilter("all");
                setMonthFilter("all");
                setWalletFilter("all");
              }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              Reset
            </button>
          )}
          <span className="fin-record-pill fin-num">
            {analytics.summary.filteredCount} / {analytics.summary.recordCount} records
          </span>
        </div>
      )}

      {(actionError || data?.syncError) && (
        <div role="alert" className="notice">
          {actionError || data?.syncError}
        </div>
      )}

      {!analytics ? (
        <div className="fin-card">
          <h2>Ready to sync your 5 core ledgers</h2>
          <p className="fin-muted">
            1. Connect your Google account with read-only Sheets access. 2. Click Sync now to pull
            All Records, Fiat Holding, Fixed Income, Equities, and Crypto Assets.
          </p>
        </div>
      ) : (
        <>
          <FinanceZoneA
            analytics={analytics}
            walletFilter={walletFilter}
            onToggleWallet={(name) => setWalletFilter((curr) => (curr === name ? "all" : name))}
          />

          <FinanceZoneB analytics={analytics} />

          <FinanceLedgerTable />
        </>
      )}

      <Dialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Spreadsheet & Google connection"
      >
        <form onSubmit={(e) => void handleSaveSheet(e)} className="fin-form">
          <Field label="Google Sheets URL or Spreadsheet ID" htmlFor="finance-sheet-id">
            <Input
              id="finance-sheet-id"
              value={sheetInput}
              onChange={(e) => setSheetInput(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              required
            />
          </Field>

          <p className="fin-muted">
            <FileSpreadsheet size={14} aria-hidden="true" /> Current sheet:{" "}
            <strong>{data?.spreadsheetTitle || data?.spreadsheetId}</strong>
          </p>

          <div className="dialog-actions">
            {google?.connected && (
              <Button
                variant="ghost"
                onClick={() => {
                  void handleDisconnectGoogle();
                  setSettingsOpen(false);
                }}
              >
                <Unlink size={15} aria-hidden="true" />
                Disconnect Google
              </Button>
            )}
            <Button variant="secondary" onClick={() => setSettingsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingSheet}>
              {savingSheet ? "Saving..." : "Save spreadsheet"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
