import { num } from "./format";
import type { Item } from "../types";

function roundToTotal(values: number[], target: number): number[] {
  if (values.length === 0) return [];
  const total = values.reduce((s, v) => s + v, 0);
  if (total <= 0) return values.map(() => 0);

  const raw = values.map((v) => (v / total) * target);
  const floors = raw.map((v) => Math.floor(v));
  let remainder = target - floors.reduce((s, v) => s + v, 0);
  const order = raw
    .map((v, k) => ({ k, frac: v - floors[k] }))
    .sort((a, b) => b.frac - a.frac);

  for (let j = 0; remainder > 0; j++, remainder--) {
    floors[order[j % order.length].k] += 1;
  }
  return floors;
}

/** Normalize positive weights of enabled items so they sum to 100. */
export function normalizeEnabledWeights(items: Item[]): Item[] {
  const activeIdx: number[] = [];
  items.forEach((it, i) => {
    if (it.enabled && num(it.weight) > 0) activeIdx.push(i);
  });
  if (activeIdx.length === 0) return items;

  const rounded = roundToTotal(
    activeIdx.map((i) => num(items[i].weight)),
    100,
  );
  const next = items.slice();
  activeIdx.forEach((idx, k) => {
    next[idx] = { ...next[idx], weight: String(rounded[k]) };
  });
  return next;
}

/**
 * Set one item's weight (0-100) and redistribute the remainder among the
 * other enabled positive-weight items proportionally, keeping the sum at 100.
 */
export function redistributeItemWeight(items: Item[], idx: number, rawValue: number): Item[] {
  if (idx < 0 || idx >= items.length || !items[idx].enabled) return items;

  const changed = Math.max(0, Math.min(100, Math.round(rawValue)));
  const next = items.slice();

  if (changed === 0) {
    next[idx] = { ...next[idx], weight: "0" };
    return normalizeEnabledWeights(next);
  }

  const otherIdx: number[] = [];
  items.forEach((it, i) => {
    if (i !== idx && it.enabled && num(it.weight) > 0) otherIdx.push(i);
  });

  if (otherIdx.length === 0) {
    next[idx] = { ...next[idx], weight: "100" };
    return next;
  }

  next[idx] = { ...next[idx], weight: String(changed) };
  const remaining = 100 - changed;
  if (remaining <= 0) {
    otherIdx.forEach((i) => {
      next[i] = { ...next[i], weight: "0" };
    });
    return next;
  }

  const rounded = roundToTotal(
    otherIdx.map((i) => num(items[i].weight)),
    remaining,
  );
  otherIdx.forEach((oi, k) => {
    next[oi] = { ...next[oi], weight: String(rounded[k]) };
  });
  return next;
}
