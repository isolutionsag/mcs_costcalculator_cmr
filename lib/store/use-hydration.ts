"use client";

import { useEffect, useState } from "react";
import { useCalculationStore } from "@/lib/store/calculation-store";

/** Wartet auf Zustand-Persist-Rehydration, bevor Screens rendern. */
export function useStoreHydration(): boolean {
  const hydrated = useCalculationStore((s) => s.hydrated);
  const setHydrated = useCalculationStore((s) => s.setHydrated);
  const [ready, setReady] = useState(hydrated);

  useEffect(() => {
    const finish = () => {
      setHydrated(true);
      setReady(true);
    };

    if (useCalculationStore.persist.hasHydrated()) {
      finish();
      return;
    }

    return useCalculationStore.persist.onFinishHydration(finish);
  }, [setHydrated]);

  return ready || hydrated;
}
