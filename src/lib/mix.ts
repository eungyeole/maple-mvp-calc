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

/**
 * Normalize enabled positive weights so they sum to 100.
 * Locked items keep their current weight; unlocked items share the remainder.
 */
export function normalizeEnabledWeights(items: Item[]): Item[] {
  const activeIdx: number[] = [];
  items.forEach((it, i) => {
    if (it.enabled && num(it.weight) > 0) activeIdx.push(i);
  });
  if (activeIdx.length === 0) return items;

  const lockedIdx = activeIdx.filter((i) => items[i].locked);
  const unlockedIdx = activeIdx.filter((i) => !items[i].locked);
  const next = items.slice();

  if (unlockedIdx.length === 0) {
    const rounded = roundToTotal(
      activeIdx.map((i) => num(items[i].weight)),
      100,
    );
    activeIdx.forEach((idx, k) => {
      next[idx] = { ...next[idx], weight: String(rounded[k]) };
    });
    return next;
  }

  const lockedSum = lockedIdx.reduce((s, i) => s + num(items[i].weight), 0);
  if (lockedSum >= 100) {
    if (lockedSum > 100) {
      const rounded = roundToTotal(
        lockedIdx.map((i) => num(items[i].weight)),
        100,
      );
      lockedIdx.forEach((idx, k) => {
        next[idx] = { ...next[idx], weight: String(rounded[k]) };
      });
    }
    unlockedIdx.forEach((idx) => {
      next[idx] = { ...next[idx], weight: "0" };
    });
    return next;
  }

  const available = 100 - lockedSum;
  const rounded = roundToTotal(
    unlockedIdx.map((i) => num(items[i].weight)),
    available,
  );
  unlockedIdx.forEach((idx, k) => {
    next[idx] = { ...next[idx], weight: String(rounded[k]) };
  });
  return next;
}

/**
 * Set one item's weight (0-100) and redistribute the remainder among the
 * other enabled unlocked items proportionally, keeping the sum at 100.
 * Locked items (other than the edited one) keep their weight fixed.
 */
export function redistributeItemWeight(items: Item[], idx: number, rawValue: number): Item[] {
  if (idx < 0 || idx >= items.length || !items[idx].enabled) return items;

  const requested = Math.max(0, Math.min(100, Math.round(rawValue)));
  const next = items.slice();

  if (requested === 0) {
    next[idx] = { ...next[idx], weight: "0" };
    return normalizeEnabledWeights(next);
  }

  let lockedOthers = 0;
  const otherUnlocked: number[] = [];
  items.forEach((it, i) => {
    if (i === idx || !it.enabled) return;
    if (it.locked) {
      if (num(it.weight) > 0) lockedOthers += num(it.weight);
    } else if (num(it.weight) > 0) {
      otherUnlocked.push(i);
    }
  });

  const available = Math.max(0, 100 - lockedOthers);
  const target = Math.min(requested, available);
  next[idx] = { ...next[idx], weight: String(target) };

  if (otherUnlocked.length > 0) {
    const remaining = available - target;
    if (remaining <= 0) {
      otherUnlocked.forEach((oi) => {
        next[oi] = { ...next[oi], weight: "0" };
      });
    } else {
      const rounded = roundToTotal(
        otherUnlocked.map((oi) => num(items[oi].weight)),
        remaining,
      );
      otherUnlocked.forEach((oi, k) => {
        next[oi] = { ...next[oi], weight: String(rounded[k]) };
      });
    }
  }

  return normalizeEnabledWeights(next);
}
