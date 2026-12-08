import type { AgendaEvent } from "../../types/agenda";
import { getStorageItem, setStorageItem } from "./base";
import { getDataGeneration, assertCurrent } from "../dataScope";
export interface Cached<T> {
  data: T;
  updatedAt: string;
}
export async function readCache<T>(
  kind: string,
  owner: string,
): Promise<Cached<T> | null> {
  try {
    const raw = await getStorageItem(`${kind}:${encodeURIComponent(owner)}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed.owner !== owner ||
      !Number.isFinite(Date.parse(parsed.updatedAt)) ||
      !Array.isArray(parsed.data)
    )
      return null;
    return parsed;
  } catch {
    return null;
  }
}
export async function writeCache<T>(
  kind: string,
  owner: string,
  data: T,
  generation = getDataGeneration(),
) {
  assertCurrent(generation);
  const updatedAt = new Date().toISOString();
  try {
    await setStorageItem(
      `${kind}:${encodeURIComponent(owner)}`,
      JSON.stringify({ owner, data, updatedAt }),
      generation,
    );
  } catch {
    /* Network success is still usable if storage is full. */
  }
  assertCurrent(generation);
  return updatedAt;
}
export function reviveEvents(data: unknown): AgendaEvent[] {
  if (!Array.isArray(data)) return [];
  return data.flatMap((e) => {
    if (!e || typeof e.id !== "string" || typeof e.title !== "string")
      return [];
    const start = new Date(e.start),
      end = new Date(e.end);
    return Number.isFinite(+start) && Number.isFinite(+end) && end > start
      ? [{ ...e, start, end }]
      : [];
  });
}
