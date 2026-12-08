import path from "node:path";
import { pathToFileURL } from "node:url";

/** True, wenn diese Datei mit tsx/node gestartet wurde und nicht nur importiert wird. */
export function isDirectRun(metaUrl: string): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  return pathToFileURL(path.resolve(entry)).href === metaUrl;
}
