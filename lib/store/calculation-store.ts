"use client";

import { createAssistantDraft } from "@/lib/assistant";
import { buildNewCalculation, listSeedCalculations } from "@/lib/api";
import type {
  Calculation,
  LicenseMode,
  LineState,
} from "@/lib/data/types";
import { ensureLine } from "@/lib/defaults";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface AiSession {
  mode: "start" | "chat";
  messages: ChatMessage[];
  draftCalculationId: string | null;
  transcriptName: string | null;
  highlightedBausteinIds: string[];
}

export interface AppSettings {
  language: "de";
  showDiscountByDefault: boolean;
  /** Name im Word-Export, Zeile «Erstellt von». */
  authorName: string;
}

interface CalculationStore {
  calculations: Calculation[];
  ai: AiSession;
  settings: AppSettings;
  hydrated: boolean;
  setHydrated: (value: boolean) => void;
  list: () => Calculation[];
  getById: (id: string) => Calculation | undefined;
  create: (input: {
    name: string;
    customer: string;
    contactPerson: string;
  }) => Calculation;
  upsert: (calculation: Calculation) => void;
  update: (id: string, patch: Partial<Calculation>) => void;
  setLicenseMode: (id: string, mode: LicenseMode) => void;
  setLine: (id: string, bausteinId: string, patch: Partial<LineState>) => void;
  toggleLine: (id: string, bausteinId: string, included?: boolean) => void;
  saveDraft: (id: string) => void;
  ensureAiDraft: () => Calculation;
  setAiMode: (mode: "start" | "chat") => void;
  resetAiChat: () => void;
  addChatMessage: (message: Omit<ChatMessage, "id" | "createdAt"> & Partial<Pick<ChatMessage, "id" | "createdAt">>) => void;
  setTranscriptName: (name: string | null) => void;
  setHighlights: (ids: string[]) => void;
  clearHighlights: () => void;
  setShowDiscountByDefault: (value: boolean) => void;
  setAuthorName: (value: string) => void;
}

const defaultAi: AiSession = {
  mode: "start",
  messages: [],
  draftCalculationId: null,
  transcriptName: null,
  highlightedBausteinIds: [],
};

const defaultSettings: AppSettings = {
  language: "de",
  showDiscountByDefault: true,
  authorName: "",
};

export const useCalculationStore = create<CalculationStore>()(
  persist(
    (set, get) => ({
      calculations: listSeedCalculations(),
      ai: defaultAi,
      settings: defaultSettings,
      hydrated: false,
      setHydrated: (value) => set({ hydrated: value }),
      list: () => get().calculations,
      getById: (id) => get().calculations.find((item) => item.id === id),
      create: (input) => {
        const calculation = buildNewCalculation(input);
        set((state) => ({
          calculations: [calculation, ...state.calculations],
        }));
        return calculation;
      },
      upsert: (calculation) => {
        set((state) => {
          const exists = state.calculations.some((item) => item.id === calculation.id);
          return {
            calculations: exists
              ? state.calculations.map((item) =>
                  item.id === calculation.id ? calculation : item,
                )
              : [calculation, ...state.calculations],
          };
        });
      },
      update: (id, patch) => {
        set((state) => ({
          calculations: state.calculations.map((item) =>
            item.id === id ? { ...item, ...patch } : item,
          ),
        }));
      },
      setLicenseMode: (id, mode) => {
        get().update(id, { licenseMode: mode });
      },
      setLine: (id, bausteinId, patch) => {
        const current = get().getById(id);
        if (!current) return;
        const existing = ensureLine(current.lines, bausteinId);
        const nextLine = { ...existing, ...patch };
        get().update(id, {
          lines: { ...current.lines, [bausteinId]: nextLine },
        });
      },
      toggleLine: (id, bausteinId, included) => {
        const current = get().getById(id);
        if (!current) return;
        const existing = ensureLine(current.lines, bausteinId, {
          included: false,
          quantity: 1,
        });
        const nextIncluded =
          included != null ? included : !existing.included;
        get().setLine(id, bausteinId, {
          included: nextIncluded,
          quantity: existing.quantity || 1,
        });
      },
      saveDraft: (id) => {
        get().update(id, { status: "entwurf" });
      },
      ensureAiDraft: () => {
        const { ai, getById, upsert } = get();
        if (ai.draftCalculationId) {
          const existing = getById(ai.draftCalculationId);
          if (existing) return existing;
        }
        const draft = createAssistantDraft();
        upsert(draft);
        set((state) => ({
          ai: { ...state.ai, draftCalculationId: draft.id },
        }));
        return draft;
      },
      setAiMode: (mode) => {
        set((state) => ({ ai: { ...state.ai, mode } }));
      },
      resetAiChat: () => {
        set({
          ai: {
            ...defaultAi,
            draftCalculationId: null,
          },
        });
      },
      addChatMessage: (message) => {
        const entry: ChatMessage = {
          id: message.id ?? `msg-${Date.now()}-${Math.random().toString(16).slice(2)}`,
          createdAt: message.createdAt ?? new Date().toISOString(),
          role: message.role,
          content: message.content,
        };
        set((state) => ({
          ai: {
            ...state.ai,
            messages: [...state.ai.messages, entry],
          },
        }));
      },
      setTranscriptName: (name) => {
        set((state) => ({ ai: { ...state.ai, transcriptName: name } }));
      },
      setHighlights: (ids) => {
        set((state) => ({
          ai: { ...state.ai, highlightedBausteinIds: ids },
        }));
      },
      clearHighlights: () => {
        set((state) => ({
          ai: { ...state.ai, highlightedBausteinIds: [] },
        }));
      },
      setShowDiscountByDefault: (value) => {
        set((state) => ({
          settings: { ...state.settings, showDiscountByDefault: value },
        }));
      },
      setAuthorName: (value) => {
        set((state) => ({
          settings: { ...state.settings, authorName: value },
        }));
      },
    }),
    {
      name: "mcs-calculations-v02",
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
      merge: (persisted, current) => {
        const stored = persisted as Partial<CalculationStore> | undefined;
        return {
          ...current,
          ...stored,
          ai: {
            ...defaultAi,
            ...stored?.ai,
            messages: stored?.ai?.messages ?? [],
            highlightedBausteinIds: stored?.ai?.highlightedBausteinIds ?? [],
          },
          settings: { ...defaultSettings, ...stored?.settings },
        };
      },
      partialize: (state) => ({
        calculations: state.calculations,
        ai: {
          ...state.ai,
          highlightedBausteinIds: [],
        },
        settings: state.settings,
      }),
    },
  ),
);
