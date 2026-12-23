import { useState } from "react";
import { PlanTab } from "./components/PlanTab";
import { RecoveryTab } from "./components/RecoveryTab";
import { SummaryTab } from "./components/SummaryTab";
import {
  capOf,
  computeDerived,
  itemRecPct,
  normalizeHyunPlan,
  ROUTE_CAP_IDS,
  ROUTE_IDS,
} from "./lib/calc";
import { CAP, HYUN_PLANS } from "./lib/constants";
import { num } from "./lib/format";
import { normalizeEnabledWeights, redistributeItemWeight } from "./lib/mix";
import { loadCreditItems, loadFormState, loadItems, saveCreditItems, saveItems, setStored } from "./lib/storage";
import type { CreditItem, FormKey, FormState, HyunPlan, Item, RouteId, Tab } from "./types";

function loadActiveTab(): Tab {
  try {
    const saved = sessionStorage.getItem("mvp_active_tab");
    if (saved && ["plan", "recovery", "summary"].includes(saved)) return saved as Tab;
  } catch {
    // ignore storage errors
  }
  return "plan";
}

export default function App() {
  const [form, setForm] = useState<FormState>(loadFormState);
  const [items, setItems] = useState<Item[]>(loadItems);
  const [creditItems, setCreditItems] = useState<CreditItem[]>(loadCreditItems);
  const [activeTab, setActiveTab] = useState<Tab>(loadActiveTab);
  const [pickerOpen, setPickerOpen] = useState(false);

  const patchForm = (patch: Partial<FormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    (Object.keys(patch) as FormKey[]).forEach((k) => {
      const v = patch[k];
      if (v !== undefined) setStored(k, v);
    });
  };

  const setField = (key: FormKey, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setStored(key, value);
  };

  const commitItems = (next: Item[]) => {
    setItems(next);
    saveItems(next);
  };

  const hyunPlan = normalizeHyunPlan(form.hyunPlan);
  const activeTier = num(form.tier) || 1500000;
  const auctionFee = num(form.auctionFee) || 3;
  const customAdded = form.customAdded === "true";
  const routeState: Record<RouteId, string> = {
    hyun: form.state_hyun,
    nexon: form.state_nexon,
    culture: form.state_culture,
    book: form.state_book,
    custom: customAdded ? "open" : "none",
  };
  const used: Record<RouteId, number> = {
    hyun: num(form.used_hyun),
    nexon: num(form.used_nexon),
    culture: num(form.used_culture),
    book: num(form.used_book),
    custom: customAdded ? num(form.used_custom) : 0,
  };
  const rates: Record<RouteId, number> = {
    hyun: num(form.rateHyun),
    nexon: num(form.rateNexon),
    culture: num(form.rateCulture),
    book: num(form.rateBook),
    custom: customAdded ? num(form.rateCustom) : 0,
  };
  const customCap = customAdded ? num(form.customCap) : 0;
  const perfMet = form.perfMet === "true";
  const creditClaimed = form.creditClaimed === "true";
  const includeCreditRecovery = form.includeCreditRecovery === "true";
  const currentCash = num(form.currentCash);
  const mesoPrice = num(form.mesoPrice);

  const derived = computeDerived({
    activeTier,
    auctionFee,
    currentCash,
    mesoPrice,
    items,
    hyunPlan,
    routeState,
    used,
    rates,
    customCap,
    perfMet,
    creditClaimed,
    includeCreditRecovery,
    heldCredit: num(form.heldCredit),
    creditItems,
  });

  const now = new Date();
  const monthLabel = now.getFullYear() + "년 " + (now.getMonth() + 1) + "월 기준 · 13주 합산";

  const switchTab = (tab: Tab) => {
    setActiveTab(tab);
    try {
      sessionStorage.setItem("mvp_active_tab", tab);
    } catch {
      // ignore storage errors
    }
  };

  const applyHyunPlan = (nextPlan: HyunPlan) => {
    const patch: Partial<FormState> = {
      hyunPlan: nextPlan,
      rateHyun: String(HYUN_PLANS[nextPlan].rate),
    };
    if (form.state_hyun === "done") {
      patch.used_hyun = String(HYUN_PLANS[nextPlan].cap);
    }
    patchForm(patch);
  };

  const setRouteState = (id: RouteId, nextState: string) => {
    const patch: Partial<FormState> = {};
    const raw = patch as Record<string, string>;
    raw[`state_${id}`] = nextState;
    const cap = capOf(id, hyunPlan, customCap);
    if (nextState === "open") {
      raw[`used_${id}`] = "0";
    } else if (nextState === "done") {
      raw[`used_${id}`] = String(cap);
      if (id !== "custom") raw[`amt${ROUTE_CAP_IDS[id]}`] = "0";
    }
    patchForm(patch);
    // Preserve original persistence behavior: standard routes store used_* as base CAP when done.
    if (nextState === "done") setStored(`used_${id}`, id === "custom" ? cap : CAP);
  };

  const handleAddCustomRoute = () => {
    patchForm({
      customAdded: "true",
      state_custom: "open",
      customName: "",
      customCap: "200000",
      used_custom: "0",
      rateCustom: "0",
    });
  };

  const handleDeleteCustomRoute = () => {
    patchForm({
      customAdded: "false",
      state_custom: "open",
      customName: "",
      customCap: "200000",
      used_custom: "0",
      rateCustom: "0",
    });
  };

  const handleResetMonth = () => {
    const ok = window.confirm(
      "새 달 한도로 리셋할까요?\n모든 충전 수단의 이번 달 사용액과 한도 완료 상태, 메이플크레딧 체크가 초기화됩니다.",
    );
    if (!ok) return;
    const patch: Partial<FormState> = { creditClaimed: "false" };
    const raw = patch as Record<string, string>;
    ROUTE_IDS.forEach((id) => {
      raw[`state_${id}`] = "open";
      raw[`used_${id}`] = "0";
      if (id !== "custom") raw[`amt${ROUTE_CAP_IDS[id]}`] = "0";
    });
    patchForm(patch);
  };

  const handleAddPreset = (preset: {
    name: string;
    cash: number;
    priceEok: number;
    sub: string;
  }) => {
    const next: Item[] = [
      ...items,
      {
        name: preset.name,
        cash: preset.cash,
        qty: 1,
        priceEok: preset.priceEok,
        enabled: items.length === 0,
        locked: false,
        preset: true,
        weight: 50,
      },
    ];
    commitItems(normalizeEnabledWeights(next));
    setPickerOpen(false);
  };

  const handleAddCustom = () => {
    const next: Item[] = [
      ...items,
      {
        name: "새 캐시템",
        cash: 2000,
        qty: 1,
        priceEok: 0.5,
        enabled: items.length === 0,
        locked: false,
        preset: false,
        weight: 50,
      },
    ];
    commitItems(normalizeEnabledWeights(next));
    setPickerOpen(false);
  };

  const handleToggleEnabled = (idx: number, checked: boolean) => {
    const next = items.map((it, i) => {
      if (i !== idx) return it;
      const weight = checked && num(it.weight) <= 0 ? 50 : it.weight;
      return { ...it, enabled: checked, locked: checked ? it.locked : false, weight };
    });
    commitItems(normalizeEnabledWeights(next));
  };

  const handleToggleItemLock = (idx: number, locked: boolean) => {
    const next = items.map((it, i) => (i === idx ? { ...it, locked } : it));
    commitItems(normalizeEnabledWeights(next));
  };

  const handleItemChange = (
    idx: number,
    field: "name" | "cash" | "priceEok" | "weight",
    value: string,
  ) => {
    if (field === "weight") {
      commitItems(redistributeItemWeight(items, idx, num(value)));
      return;
    }
    const target = items[idx];
    if (!target) return;
    // Preset items keep their fixed name and per-unit cash; only sale price is editable.
    if (target.preset && (field === "name" || field === "cash")) return;
    const next = items.map((it, i) => (i === idx ? { ...it, [field]: value } : it));
    commitItems(next);
  };

  const handleDeleteItem = (idx: number) => {
    const next = items.filter((_, i) => i !== idx);
    commitItems(normalizeEnabledWeights(next));
  };

  const handleEqualMix = () => {
    const next = items.map((it) =>
      it.enabled ? { ...it, weight: 50, locked: false } : it,
    );
    commitItems(normalizeEnabledWeights(next));
  };

  const handleSortRec = () => {
    const feeMul = 1 - auctionFee / 100;
    const next = [...items].sort(
      (a, b) =>
        itemRecPct(b, mesoPrice, feeMul, derived.effBonusPct) -
        itemRecPct(a, mesoPrice, feeMul, derived.effBonusPct),
    );
    commitItems(next);
  };

  const handleCreditItemChange = (
    idx: number,
    field: "name" | "cost" | "priceEok",
    value: string,
  ) => {
    const target = creditItems[idx];
    if (!target) return;
    // Preset items keep their fixed credit cost and name; only sale price is editable.
    if (!target.custom && field !== "priceEok") return;
    const next = creditItems.map((it, i) => (i === idx ? { ...it, [field]: value } : it));
    setCreditItems(next);
    saveCreditItems(next);
  };

  const handleCreditToggle = (idx: number, checked: boolean) => {
    const next = creditItems.map((it, i) => (i === idx ? { ...it, enabled: checked } : it));
    setCreditItems(next);
    saveCreditItems(next);
  };

  const handleAddCreditItem = () => {
    const next: CreditItem[] = [
      ...creditItems,
      { name: "", cost: "0", priceEok: "0", enabled: true, custom: true },
    ];
    setCreditItems(next);
    saveCreditItems(next);
  };

  const handleDeleteCreditItem = (idx: number) => {
    if (!creditItems[idx]?.custom) return;
    const next = creditItems.filter((_, i) => i !== idx);
    setCreditItems(next);
    saveCreditItems(next);
  };

  return (
    <div className="wrap">
      <div className="header">
        <h1>메이플 MVP작 계산기</h1>
        <div className="meta" id="monthLabel">{monthLabel}</div>
      </div>

      {/* Sticky single-column summary + tabs */}
      <div className="sticky-top">
        <section className="hero-compact">
          <div className="hero-compact-head">
            <div className="hero-compact-row">
              <span className="hero-label" id="heroTargetLabel">{derived.heroTargetLabel}</span>
              <span className="hero-badge" id="heroPct">{derived.heroPct}</span>
            </div>
            <div className="hero-figure" style={{ fontSize: 28, marginTop: 2 }}>
              <span id="heroNeeded">{derived.heroNeeded}</span>
              <span className="unit" style={{ fontSize: 15 }}>캐시</span>
            </div>
          </div>
          <div className="hero-compact-mid">
            <div className="bar-track" style={{ margin: "8px 0 0" }}>
              <div
                className="bar-fill"
                id="heroBar"
                style={{ transform: `scaleX(${derived.heroBarScale})` }}
              ></div>
            </div>
            <div className="hero-note" id="heroNote" style={{ marginTop: 7, fontSize: 11 }}>
              {derived.heroNote}
            </div>
          </div>
          <div className="hero-compact-metrics">
            <div className="m">
              <div className="k">예상 실결제</div>
              <div className="v" id="heroRealPay">{derived.heroRealPay}</div>
            </div>
            <div className="m">
              <div className="k">회수율</div>
              <div className="v" id="heroRecRate">{derived.heroRecRate}</div>
            </div>
            <div className="m">
              <div className="k">최종 체감</div>
              <div className="v" id="heroNetFinal">{derived.heroNetFinal}</div>
            </div>
          </div>
        </section>

        <div className="main-tabs" id="mainTabs">
          <button
            type="button"
            data-tab="plan"
            className={activeTab === "plan" ? "active" : ""}
            onClick={() => switchTab("plan")}
          >
            목표 · 수단
          </button>
          <button
            type="button"
            data-tab="recovery"
            className={activeTab === "recovery" ? "active" : ""}
            onClick={() => switchTab("recovery")}
          >
            회수 계산
          </button>
          <button
            type="button"
            data-tab="summary"
            className={activeTab === "summary" ? "active" : ""}
            onClick={() => switchTab("summary")}
          >
            손익 요약
          </button>
        </div>
      </div>

      {/* 3-column desktop board / tabbed mobile view */}
      <div className="board">
        <PlanTab
          active={activeTab === "plan"}
          form={form}
          derived={derived}
          activeTier={activeTier}
          hyunPlan={hyunPlan}
          setField={setField}
          onAddCash={(delta) => setField("currentCash", String(num(form.currentCash) + delta))}
          onResetCash={() => setField("currentCash", "0")}
          onTierChange={(tier) => patchForm({ tier: String(tier) })}
          setRouteState={setRouteState}
          applyHyunPlan={applyHyunPlan}
          onResetMonth={handleResetMonth}
          onAddCustomRoute={handleAddCustomRoute}
          onDeleteCustomRoute={handleDeleteCustomRoute}
        />
        <RecoveryTab
          active={activeTab === "recovery"}
          form={form}
          derived={derived}
          items={items}
          creditItems={creditItems}
          auctionFee={auctionFee}
          pickerOpen={pickerOpen}
          setField={setField}
          onFeeChange={(fee) => patchForm({ auctionFee: String(fee) })}
          onTogglePicker={() => setPickerOpen((v) => !v)}
          onAddPreset={handleAddPreset}
          onAddCustom={handleAddCustom}
          onItemChange={handleItemChange}
          onToggleEnabled={handleToggleEnabled}
          onToggleItemLock={handleToggleItemLock}
          onDeleteItem={handleDeleteItem}
          onEqualMix={handleEqualMix}
          onSortRec={handleSortRec}
          onCreditItemChange={handleCreditItemChange}
          onCreditToggle={handleCreditToggle}
          onAddCreditItem={handleAddCreditItem}
          onDeleteCreditItem={handleDeleteCreditItem}
        />
        <SummaryTab active={activeTab === "summary"} derived={derived} />
      </div>
    </div>
  );
}
