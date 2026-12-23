import { CREDIT_PRESETS, DEFAULTS, DEFAULT_ITEMS, MVP_ITEM_PRESETS, PREFIX } from "./constants";
import { num } from "./format";
import { normalizeEnabledWeights } from "./mix";
import type { CreditItem, FormState, Item, PersistValue } from "../types";

export function getStored(key: string): string {
  try {
    const v = localStorage.getItem(PREFIX + key);
    return v === null ? ((DEFAULTS as Record<string, string>)[key] ?? "") : v;
  } catch {
    return (DEFAULTS as Record<string, string>)[key] ?? "";
  }
}

export function setStored(key: string, val: PersistValue): void {
  try {
    localStorage.setItem(PREFIX + key, String(val));
  } catch {
    // ignore storage errors
  }
}

export function loadFormState(): FormState {
  const state = {} as FormState;
  (Object.keys(DEFAULTS) as (keyof FormState)[]).forEach((key) => {
    state[key] = getStored(key);
  });
  // Migrate custom route data saved before the "추가/삭제" UX existed.
  try {
    if (localStorage.getItem(PREFIX + "customAdded") === null) {
      const hasName = (localStorage.getItem(PREFIX + "customName") || "").trim() !== "";
      const hasRate = num(localStorage.getItem(PREFIX + "rateCustom") || "0") > 0;
      const hasUsed = num(localStorage.getItem(PREFIX + "used_custom") || "0") > 0;
      const hasState = localStorage.getItem(PREFIX + "state_custom") !== null;
      if (hasName || hasRate || hasUsed || hasState) state.customAdded = "true";
    }
  } catch {
    // ignore storage errors
  }
  return state;
}

export function normalizeItem(it: Partial<Item>): Item {
  const cash = num(it.cash);
  const qty = num(it.qty) || 1;
  const priceEok = num(it.priceEok);
  const hasEnabled = typeof it.enabled === "boolean";
  const hasWeight = Number.isFinite(Number(it.weight)) && Number(it.weight) >= 0;
  const defaultW = cash > 0 ? Math.max(10, Math.min(100, Math.round((cash * qty) / 10000))) : 50;
  const name = String(it.name || "새 캐시템");
  const preset =
    typeof it.preset === "boolean"
      ? it.preset
      : MVP_ITEM_PRESETS.some((p) => p.name === name);
  return {
    name,
    cash,
    priceEok,
    qty,
    enabled: hasEnabled ? (it.enabled as boolean) : true,
    locked: typeof it.locked === "boolean" ? it.locked : false,
    preset,
    weight: hasWeight ? Number(it.weight) : defaultW,
  };
}

function defaultItems(): Item[] {
  return DEFAULT_ITEMS.map((x) => normalizeItem({ ...x }));
}

export function loadItems(): Item[] {
  try {
    const raw = localStorage.getItem(PREFIX + "items_json");
    if (!raw) return normalizeEnabledWeights(defaultItems());
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr) || arr.length === 0) return normalizeEnabledWeights(defaultItems());
    return normalizeEnabledWeights(arr.map((x: Partial<Item>) => normalizeItem(x)));
  } catch {
    return normalizeEnabledWeights(defaultItems());
  }
}

function defaultPresetCreditItems(): CreditItem[] {
  return CREDIT_PRESETS.map((p) => ({
    name: p.name,
    cost: String(p.cost),
    priceEok: "0",
    enabled: false,
    custom: false,
  }));
}

function migrateLegacyCreditItems(): CreditItem[] {
  let oldNameRaw: string | null = null;
  let oldCostRaw: string | null = null;
  let oldPriceRaw: string | null = null;
  try {
    oldNameRaw = localStorage.getItem(PREFIX + "creditItemName");
    oldCostRaw = localStorage.getItem(PREFIX + "creditItemCost");
    oldPriceRaw = localStorage.getItem(PREFIX + "creditItemPriceEok");
  } catch {
    // ignore storage errors
  }
  const oldName = (oldNameRaw ?? "프라임 큐브").trim() || "프라임 큐브";
  const oldCost = oldCostRaw === null ? 12000 : num(oldCostRaw) || 12000;
  const oldPrice = oldPriceRaw === null ? 4.5 : num(oldPriceRaw);

  // Fresh defaults: 프라임 에디 큐브 + 프라임 큐브 enabled
  if (oldNameRaw === null && oldCostRaw === null && oldPriceRaw === null) {
    return defaultPresetCreditItems().map((it) => {
      if (it.name === "프라임 에디 큐브") return { ...it, enabled: true };
      if (it.name === "프라임 큐브") return { ...it, priceEok: "4.5", enabled: true };
      return it;
    });
  }

  const items = defaultPresetCreditItems();
  const idx = items.findIndex((it) => it.name === oldName);
  if (idx >= 0) {
    items[idx] = {
      ...items[idx],
      cost: String(oldCost),
      priceEok: String(oldPrice),
      enabled: oldPrice > 0,
      custom: false,
    };
  } else {
    items.push({
      name: oldName,
      cost: String(oldCost),
      priceEok: String(oldPrice),
      enabled: oldPrice > 0,
      custom: true,
    });
  }
  return items;
}

export function loadCreditItems(): CreditItem[] {
  try {
    const raw = localStorage.getItem(PREFIX + "credit_items_json");
    if (!raw) return migrateLegacyCreditItems();
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return migrateLegacyCreditItems();
    const saved = arr.map((x, i) => {
      const name = String(x?.name ?? (CREDIT_PRESETS[i]?.name ?? "크레딧 아이템"));
      const isPreset = CREDIT_PRESETS.some((p) => p.name === name);
      return {
        name,
        cost: String(num(x?.cost)),
        priceEok: String(num(x?.priceEok)),
        enabled: typeof x?.enabled === "boolean" ? x.enabled : num(x?.priceEok) > 0,
        custom: typeof x?.custom === "boolean" ? x.custom : !isPreset,
      };
    });
    // Presets are fixed and always kept in their hardcoded order; custom items follow.
    const presets = CREDIT_PRESETS.map((p) => {
      const found = saved.find((it) => it.name === p.name && !it.custom);
      return (
        found ?? {
          name: p.name,
          cost: String(p.cost),
          priceEok: "0",
          enabled: false,
          custom: false,
        }
      );
    });
    const custom = saved.filter((it) => it.custom || !CREDIT_PRESETS.some((p) => p.name === it.name));
    return [...presets, ...custom.map((it) => ({ ...it, custom: true }))];
  } catch {
    return migrateLegacyCreditItems();
  }
}

export function saveCreditItems(arr: CreditItem[]): void {
  try {
    const serialized = arr.map((it) => ({
      name: String(it.name),
      cost: num(it.cost),
      priceEok: num(it.priceEok),
      enabled: !!it.enabled,
      custom: !!it.custom,
    }));
    localStorage.setItem(PREFIX + "credit_items_json", JSON.stringify(serialized));
  } catch {
    // ignore storage errors
  }
}

export function saveItems(arr: Item[]): void {
  try {
    const serialized = arr.map((it) => ({
      name: String(it.name ?? ""),
      cash: num(it.cash),
      priceEok: num(it.priceEok),
      qty: num(it.qty) || 1,
      enabled: !!it.enabled,
      locked: !!it.locked,
      preset: !!it.preset,
      weight: num(it.weight),
    }));
    localStorage.setItem(PREFIX + "items_json", JSON.stringify(serialized));
  } catch {
    // ignore storage errors
  }
}
