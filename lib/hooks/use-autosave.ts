import { useEffect, useRef, useState } from "react";
import { getApi, type LineUpsert } from "@/lib/api";
import type { Calculation, LicenseMode, LineState } from "@/lib/data/types";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

/**
 * Debounced Autosave (~600ms) für Ablauf-Änderungen.
 * Schreibt nur geänderte Zeilen / Meta über die API.
 */
export function useAutosave(calculation: Calculation | null, readonly: boolean) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const timer = useRef<number | null>(null);
  const pendingLines = useRef<Map<string, LineState>>(new Map());
  const pendingMeta = useRef<{
    licenseMode?: LicenseMode;
    userCount?: number;
    licenseDiscountPercent?: number | null;
    licenseDiscountApproved?: boolean;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  function scheduleFlush() {
    if (readonly || !calculation) return;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void flush();
    }, 600);
  }

  async function flush() {
    if (readonly || !calculation) return;
    const lines: LineUpsert[] = [...pendingLines.current.entries()].map(
      ([bausteinId, line]) => ({ bausteinId, line }),
    );
    const meta = pendingMeta.current;
    pendingLines.current.clear();
    pendingMeta.current = null;
    if (lines.length === 0 && !meta) return;

    setStatus("saving");
    try {
      const api = getApi();
      if (
        meta?.licenseMode != null ||
        meta?.userCount != null ||
        meta?.licenseDiscountPercent != null ||
        meta?.licenseDiscountApproved != null
      ) {
        await api.updateCalculation(calculation.id, {
          ...(meta.licenseMode != null
            ? { licenseMode: meta.licenseMode }
            : {}),
          ...(meta.userCount != null ? { userCount: meta.userCount } : {}),
          ...(meta.licenseDiscountPercent != null
            ? { licenseDiscountPercent: meta.licenseDiscountPercent }
            : {}),
          ...(meta.licenseDiscountApproved != null
            ? { licenseDiscountApproved: meta.licenseDiscountApproved }
            : {}),
        });
      }
      if (lines.length > 0) {
        await api.upsertCalculationLines(calculation.id, lines);
      }
      setStatus("saved");
      window.setTimeout(() => setStatus((s) => (s === "saved" ? "idle" : s)), 2000);
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  }

  function queueLine(bausteinId: string, line: LineState) {
    pendingLines.current.set(bausteinId, line);
    scheduleFlush();
  }

  function queueLicenseMode(mode: LicenseMode) {
    pendingMeta.current = { ...(pendingMeta.current ?? {}), licenseMode: mode };
    scheduleFlush();
  }

  function queueUserCount(userCount: number) {
    pendingMeta.current = { ...(pendingMeta.current ?? {}), userCount };
    scheduleFlush();
  }

  function queueLicenseDiscount(licenseDiscountPercent: number) {
    pendingMeta.current = {
      ...(pendingMeta.current ?? {}),
      licenseDiscountPercent,
      licenseDiscountApproved: false,
    };
    scheduleFlush();
  }

  function queueLicenseDiscountApproval() {
    pendingMeta.current = {
      ...(pendingMeta.current ?? {}),
      licenseDiscountApproved: true,
    };
    scheduleFlush();
  }

  async function saveNow() {
    if (timer.current) window.clearTimeout(timer.current);
    await flush();
  }

  return {
    status,
    queueLine,
    queueLicenseMode,
    queueUserCount,
    queueLicenseDiscount,
    queueLicenseDiscountApproval,
    saveNow,
    setStatus,
  };
}
