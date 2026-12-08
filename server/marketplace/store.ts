import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StoredPrice } from "./types";

/**
 * Speicher für zuletzt geholte Preise.
 * Kalkulationen lesen diese Datei nicht von selbst: eine bestehende
 * Kalkulation behält die Preise, mit denen sie erstellt wurde.
 * Später kann eine Dataverse-Tabelle dieselbe Schnittstelle erfüllen.
 */
export interface PriceStore {
  read(): Promise<StoredPrice[]>;
  write(prices: StoredPrice[]): Promise<void>;
}

export class FilePriceStore implements PriceStore {
  constructor(private readonly filePath = path.resolve("data/prices.json")) {}

  async read(): Promise<StoredPrice[]> {
    try {
      const text = await readFile(this.filePath, "utf8");
      const parsed = JSON.parse(text) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed as StoredPrice[];
    } catch (error) {
      const missing = error instanceof Error && "code" in error && error.code === "ENOENT";
      if (missing) return [];
      throw error;
    }
  }

  async write(prices: StoredPrice[]): Promise<void> {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    const temp = `${this.filePath}.tmp`;
    await writeFile(temp, `${JSON.stringify(prices, null, 2)}\n`, "utf8");
    await rename(temp, this.filePath);
  }
}

export class MemoryPriceStore implements PriceStore {
  prices: StoredPrice[] = [];
  writes = 0;

  async read(): Promise<StoredPrice[]> {
    return this.prices.map((price) => ({ ...price }));
  }

  async write(prices: StoredPrice[]): Promise<void> {
    this.writes += 1;
    this.prices = prices.map((price) => ({ ...price }));
  }
}
