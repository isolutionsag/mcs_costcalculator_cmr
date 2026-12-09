import type { Baustein } from "@/lib/data/types";

let cache: Baustein[] = [];

export function setPlatformBausteinCache(items: Baustein[]): void {
  cache = items;
}

export function readPlatformBausteinCache(): Baustein[] {
  return cache;
}
