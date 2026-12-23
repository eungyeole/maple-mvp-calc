import { CAP, CREDIT_PRESETS, HYUN_PLANS, MIX_COLORS, TIER_NAMES } from "./constants";
import { comma, manwon, num, won } from "./format";
import type { CreditItem, HyunPlan, Item, RouteId } from "../types";

export const ROUTE_IDS: RouteId[] = ["hyun", "nexon", "culture", "book", "custom"];
export const ROUTE_CAP_IDS: Record<RouteId, string> = {
  hyun: "Hyun",
  nexon: "Nexon",
  culture: "Culture",
  book: "Book",
  custom: "Custom",
};

export function normalizeHyunPlan(v: string): HyunPlan {
  return (HYUN_PLANS as Record<string, unknown>)[v] ? (v as HyunPlan) : "normal";
}

export function capOf(id: RouteId, hyunPlan: HyunPlan, customCap: number = CAP): number {
  if (id === "hyun") return HYUN_PLANS[hyunPlan].cap;
  if (id === "custom") return Math.max(0, customCap);
  return CAP;
}

export function leftLimitOf(
  id: RouteId,
  routeState: Record<RouteId, string>,
  used: Record<RouteId, number>,
  hyunPlan: HyunPlan,
  customCap: number = CAP,
): number {
  const cap = capOf(id, hyunPlan, customCap);
  const st = routeState[id];
  if (st === "done" || st === "none") return 0;
  if (id === "hyun" && hyunPlan === "none") return 0;
  return Math.max(0, cap - Math.min(cap, used[id]));
}

export function itemRecPct(item: Item, mesoWon: number, feeMul: number, bonusPct: number): number {
  const c = num(item.cash);
  if (c <= 0) return 0;
  const rawPct = ((num(item.priceEok) * feeMul * mesoWon) / c) * 100;
  return rawPct + bonusPct;
}

export interface CalcArgs {
  activeTier: number;
  auctionFee: number;
  currentCash: number;
  mesoPrice: number;
  items: Item[];
  hyunPlan: HyunPlan;
  routeState: Record<RouteId, string>;
  used: Record<RouteId, number>;
  rates: Record<RouteId, number>;
  customCap: number;
  perfMet: boolean;
  creditClaimed: boolean;
  includeCreditRecovery: boolean;
  heldCredit: number;
  creditItems: CreditItem[];
}

export interface MinusValue {
  text: string;
  cls: string;
}

export type ItemMeta =
  | { kind: "active"; autoQty: number; allocWon: number; estEok: number }
  | { kind: "text"; text: string };

export interface ItemReadout {
  rec: number;
  recCls: string;
  weightPct: string;
  shareText: string;
  meta: ItemMeta;
}

export interface MixSegment {
  width: string;
  color: string;
}

export interface MixLegend {
  color: string;
  text: string;
}

export interface CreditPick {
  name: string;
  label: string;
  count: number;
}

export interface CreditOptimizationResult {
  counts: number[];
  spentPoints: number;
  totalQty: number;
  totalPriceEok: number;
}

export interface Derived {
  left: Record<RouteId, number>;
  amt: Record<RouteId, number>;
  pay: Record<RouteId, number>;
  save: Record<RouteId, number>;
  amtH: number;
  allocated: number;
  overflow: number;
  giftSave: number;
  cashPayTotal: number;
  spendTarget: number;
  recoveryVal: number;
  totalNetEok: number;
  calcRecRate: number;
  cardBonusCredit: number;
  purchaseCreditPts: number;
  totalCreditPts: number;
  cQty: number;
  cRemPts: number;
  cNetEok: number;
  cRawWon: number;
  creditVal: number;
  cUnitWon: number;
  spentCreditPts: number;
  creditCounts: number[];
  creditPicks: CreditPick[];
  netFinal: number;
  effTotalRec: string;
  effBonusPct: number;

  // hero
  heroTargetLabel: string;
  heroPct: string;
  heroNeeded: string;
  heroBarScale: number;
  heroNote: string;
  heroRealPay: string;
  heroRecRate: string;
  heroNetFinal: string;

  // route rows
  routeTags: Record<RouteId, { text: string; cls: string }>;
  routeMeta: Record<RouteId, { payText: string; saveText: string }>;
  routeRows: Record<RouteId, { isOpen: boolean; isOff: boolean; switchLabel: string }>;

  // credit box
  creditEstTag: string;
  creditTotalPtsText: string;
  creditMesoEokText: string;
  creditWonText: string;
  creditUnitText: string;

  // summary
  sumNeed: string;
  sumGiftSave: MinusValue;
  sumCardSave: MinusValue;
  sumRecovery: MinusValue;
  sumCreditVal: MinusValue;
  sumMesoNetText: string;
  sumCreditPtsText: string;
  sumNetFinal: string;
  sumBadge: { text: string; cls: string };

  // item mix
  mixHasAny: boolean;
  mixCount: number;
  mixSpendTargetText: string;
  mixSegments: MixSegment[];
  mixLegend: MixLegend[];
  itemReadouts: ItemReadout[];
}

function minusValue(val: number): MinusValue {
  const r = Math.round(val);
  if (r <= 0) return { text: "0원", cls: "v zero" };
  return { text: "-" + won(r), cls: "v green" };
}

export function optimizeCreditSpend(
  totalPoints: number,
  creditItems: CreditItem[],
): CreditOptimizationResult {
  const n = creditItems.length;
  const counts = new Array<number>(n).fill(0);
  const budget = Math.max(0, Math.floor(totalPoints));
  if (n === 0 || budget <= 0) {
    return { counts, spentPoints: 0, totalQty: 0, totalPriceEok: 0 };
  }

  const costs = creditItems.map((it) => Math.max(1, Math.round(num(it.cost))));
  const values = creditItems.map((it) => (it.enabled ? num(it.priceEok) : 0));
  const hasValue = values.some((v) => v > 0);
  if (!hasValue) {
    return { counts, spentPoints: 0, totalQty: 0, totalPriceEok: 0 };
  }

  // Unbounded knapsack: maximize total sale value (억) within the point budget.
  // dpVal[b]  = best total priceEok achievable with at most b points
  // dpSpent[b]= minimum spent points among combinations achieving dpVal[b]
  // choice[b] = item index chosen for b (-1 means leave 1 point unused)
  const dpVal = new Float64Array(budget + 1);
  const dpSpent = new Int32Array(budget + 1);
  const choice = new Int32Array(budget + 1);
  choice.fill(-1);
  const EPS = 1e-9;

  for (let b = 1; b <= budget; b++) {
    let bestVal = dpVal[b - 1];
    let bestSpent = dpSpent[b - 1];
    let bestIdx = -1;

    for (let i = 0; i < n; i++) {
      const c = costs[i];
      if (c > b || values[i] <= 0) continue;
      const candVal = dpVal[b - c] + values[i];
      const candSpent = dpSpent[b - c] + c;
      const better =
        candVal > bestVal + EPS ||
        (Math.abs(candVal - bestVal) <= EPS && candSpent < bestSpent);
      if (better) {
        bestVal = candVal;
        bestSpent = candSpent;
        bestIdx = i;
      }
    }

    dpVal[b] = bestVal;
    dpSpent[b] = bestSpent;
    choice[b] = bestIdx;
  }

  let b = budget;
  let spentPoints = 0;
  let totalQty = 0;
  let totalPriceEok = 0;
  while (b > 0) {
    const idx = choice[b];
    if (idx < 0) {
      b -= 1;
      continue;
    }
    counts[idx] += 1;
    spentPoints += costs[idx];
    totalQty += 1;
    totalPriceEok += values[idx];
    b -= costs[idx];
  }

  return { counts, spentPoints, totalQty, totalPriceEok };
}

export function computeDerived(args: CalcArgs): Derived {
  const {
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
    heldCredit,
    creditItems,
  } = args;

  const left: Record<RouteId, number> = {
    hyun: leftLimitOf("hyun", routeState, used, hyunPlan, customCap),
    nexon: leftLimitOf("nexon", routeState, used, hyunPlan, customCap),
    culture: leftLimitOf("culture", routeState, used, hyunPlan, customCap),
    book: leftLimitOf("book", routeState, used, hyunPlan, customCap),
    custom: leftLimitOf("custom", routeState, used, hyunPlan, customCap),
  };

  const current = currentCash;
  const totalHave = current;
  const needed = Math.max(0, activeTier - totalHave);
  const pct = activeTier > 0 ? Math.min(100, Math.round((totalHave / activeTier) * 100)) : 0;

  // Real-time optimal allocation from remaining limits (no manual plan input needed)
  let remAlloc = needed;
  let amtC = 0;
  let amtB = 0;
  let amtN = 0;
  let amtH = 0;
  let amtCustom = 0;
  const leftC = left.culture;
  const leftB = left.book;
  const leftN = left.nexon;
  const leftCustom = left.custom;
  let leftH = left.hyun;

  if (
    hyunPlan !== "none" &&
    routeState.hyun !== "done" &&
    perfMet &&
    !creditClaimed &&
    leftH > 0 &&
    remAlloc > 0
  ) {
    const needForCredit = Math.max(0, 50000 - used.hyun);
    if (needForCredit > 0) {
      const take = Math.min(remAlloc, Math.min(leftH, needForCredit));
      amtH += take;
      leftH -= take;
      remAlloc -= take;
    }
  }

  const allocCands = [
    { id: "culture" as RouteId, rate: rates.culture, left: leftC },
    { id: "book" as RouteId, rate: rates.book, left: leftB },
    { id: "nexon" as RouteId, rate: rates.nexon, left: leftN },
    { id: "hyun" as RouteId, rate: hyunPlan !== "none" && perfMet ? rates.hyun : 0, left: leftH },
    { id: "custom" as RouteId, rate: rates.custom, left: leftCustom },
  ].sort((x, y) => y.rate - x.rate);

  allocCands.forEach((c) => {
    if (remAlloc <= 0 || c.left <= 0 || c.rate <= 0) return;
    const take = Math.min(remAlloc, c.left);
    if (c.id === "culture") amtC += take;
    else if (c.id === "book") amtB += take;
    else if (c.id === "nexon") amtN += take;
    else if (c.id === "hyun") amtH += take;
    else if (c.id === "custom") amtCustom += take;
    remAlloc -= take;
  });

  const rateC = Math.min(100, rates.culture) / 100;
  const saveC = amtC * rateC;
  const payC = amtC - saveC;

  const rateB = Math.min(100, rates.book) / 100;
  const saveB = amtB * rateB;
  const payB = amtB - saveB;

  const rateN = Math.min(100, rates.nexon) / 100;
  const saveN = amtN * rateN;
  const payN = amtN - saveN;

  const rateCustom = Math.min(100, rates.custom) / 100;
  const saveCustom = amtCustom * rateCustom;
  const payCustom = amtCustom - saveCustom;

  const hpNow = HYUN_PLANS[hyunPlan];
  const rateH = Math.min(100, rates.hyun) / 100;
  const hyunInLimit = hyunPlan !== "none" && perfMet ? amtH : 0;
  const saveH = hyunInLimit * rateH;
  const payH = amtH;
  const usedHyunNow = routeState.hyun === "done" ? hpNow.cap : used.hyun;
  const hyunTotalMonth = usedHyunNow + amtH;
  let cardBonusCredit = 0;
  if (hyunPlan !== "none" && perfMet && !creditClaimed && amtH > 0) {
    if (hyunPlan !== "normal" && hyunTotalMonth >= 700000) cardBonusCredit = 20000;
    else if (hyunTotalMonth >= 50000) cardBonusCredit = 5000;
  }

  const allocated = amtC + amtB + amtN + amtH + amtCustom;
  const overflow = Math.max(0, needed - allocated);
  const giftSave = saveC + saveB + saveN + saveCustom;
  const cashPayTotal = payC + payB + payN + payH + payCustom + overflow;

  // Recovery calculation (same base as cashPayTotal)
  const spendTarget = allocated + overflow;
  const feeMul = 1 - auctionFee / 100;
  let calcRecRate = 0;
  let totalNetEok = 0;
  let recoveryVal = 0;

  const enabledItems = items.filter((it) => it.enabled && num(it.weight) > 0 && num(it.cash) > 0);
  const totalW = enabledItems.reduce((s, it) => s + num(it.weight), 0);
  if (totalW > 0) {
    let weightedRec = 0;
    let eokSum = 0;
    enabledItems.forEach((it) => {
      const share = num(it.weight) / totalW;
      const allocWon = spendTarget * share;
      const itemRate = (num(it.priceEok) * feeMul * mesoPrice) / num(it.cash);
      weightedRec += share * itemRate;
      eokSum += (allocWon / num(it.cash)) * num(it.priceEok) * feeMul;
    });
    calcRecRate = weightedRec;
    totalNetEok = eokSum;
    recoveryVal = spendTarget * calcRecRate;
  }

  // Maple Credit 5% + Hyundai Card bonus + existing held points -> optimal credit shop spending
  // Held points are usable for the optimal purchase plan, but only newly earned points reduce the net cost.
  const purchaseCreditPts = Math.round(spendTarget * 0.05);
  const heldCreditPts = Math.max(0, Math.round(heldCredit));
  const earnedCreditPts = purchaseCreditPts + cardBonusCredit;
  const totalCreditPts = earnedCreditPts + heldCreditPts;
  const creditOpt = optimizeCreditSpend(totalCreditPts, creditItems);
  const earnedOpt = optimizeCreditSpend(earnedCreditPts, creditItems);
  const cQty = creditOpt.totalQty;
  const spentCreditPts = creditOpt.spentPoints;
  const cRemPts = totalCreditPts - spentCreditPts;
  const cNetEok = creditOpt.totalPriceEok * feeMul;
  const cRawWon = Math.round(cNetEok * mesoPrice);
  const earnedNetEok = earnedOpt.totalPriceEok * feeMul;
  const earnedRawWon = Math.round(earnedNetEok * mesoPrice);
  const creditVal = includeCreditRecovery ? earnedRawWon : 0;
  const cUnitWon = spentCreditPts > 0 ? cRawWon / spentCreditPts : 0;
  const creditCounts = creditOpt.counts;
  const creditPicks: CreditPick[] = creditItems
    .map((it, i) => ({
      name: it.name,
      label:
        CREDIT_PRESETS.find((p) => p.name === it.name && !it.custom)?.label ??
        (it.name.trim() || "직접 입력"),
      count: creditCounts[i] ?? 0,
    }))
    .filter((p) => p.count > 0);

  const netNoCredit = cashPayTotal - saveH - recoveryVal;
  const netFinal = netNoCredit - creditVal;

  const routeMeta: Record<RouteId, { payText: string; saveText: string }> = {
    culture: {
      payText: amtC > 0 ? manwon(amtC) + " (" + won(payC) + ")" : "0원",
      saveText: won(saveC),
    },
    book: {
      payText: amtB > 0 ? manwon(amtB) + " (" + won(payB) + ")" : "0원",
      saveText: won(saveB),
    },
    nexon: {
      payText: amtN > 0 ? manwon(amtN) + " (" + won(payN) + ")" : "0원",
      saveText: won(saveN),
    },
    hyun: {
      payText: amtH > 0 ? manwon(amtH) + " (" + won(payH) + ")" : "0원",
      saveText: won(saveH),
    },
    custom: {
      payText: amtCustom > 0 ? manwon(amtCustom) + " (" + won(payCustom) + ")" : "0원",
      saveText: won(saveCustom),
    },
  };

  const routeTags = {} as Record<RouteId, { text: string; cls: string }>;
  const routeRows = {} as Record<RouteId, { isOpen: boolean; isOff: boolean; switchLabel: string }>;
  ROUTE_IDS.forEach((id) => {
    const st = routeState[id];
    const l = left[id];
    if (id === "hyun" && hyunPlan === "none") {
      routeTags[id] = { text: "미보유", cls: "tag done" };
    } else if (st === "none") {
      routeTags[id] = { text: "없음", cls: "tag done" };
    } else if (st === "done") {
      routeTags[id] = { text: "한도 완료", cls: "tag done" };
    } else if (used[id] > 0) {
      routeTags[id] = { text: "잔여 " + manwon(l), cls: "tag amber" };
    } else {
      routeTags[id] = { text: "잔여 " + manwon(l), cls: "tag" };
    }

    const isOpen =
      id === "hyun"
        ? hyunPlan !== "none" && st !== "done"
        : st !== "done" && st !== "none";
    routeRows[id] = {
      isOpen,
      isOff: !isOpen,
      switchLabel: id === "hyun" && hyunPlan === "none" ? "없음" : isOpen ? "사용" : "완료",
    };
  });

  // Hero
  const tierName = TIER_NAMES[activeTier] || "목표";
  const heroTargetLabel = needed === 0 ? tierName + " 달성 완료" : tierName + " 목표까지 남은 금액";
  const heroPct = pct + "%";
  const heroNeeded = comma(needed);
  const heroBarScale = pct / 100;

  const effBonusPct = spendTarget > 0 ? ((creditVal + saveH + giftSave) / spendTarget) * 100 : 0;
  const effTotalRec =
    spendTarget > 0
      ? (((recoveryVal + creditVal + saveH + giftSave) / spendTarget) * 100).toFixed(1)
      : "0.0";

  let heroNote = "현재 누적 " + comma(current) + "원";
  if (activeTier === 2500000 && totalHave > 2500000) {
    heroNote += " · 블랙 초과 " + comma(Math.min(10000000, totalHave - 2500000)) + "원 이월 가능";
  }

  const sumBadgeVal = parseFloat(effTotalRec);
  const sumBadge = {
    text: "회수율 " + effTotalRec + "%",
    cls: "rec-badge " + (sumBadgeVal >= 80 ? "high" : sumBadgeVal >= 70 ? "mid" : "low"),
  };

  // Mix live readouts (uses currentSpendTarget = activeTier - currentCash)
  const mixSpendTarget = Math.max(0, activeTier - current);
  const mixEnabledItems = items.filter((it) => it.enabled && num(it.weight) > 0 && num(it.cash) > 0);
  const mixTotalW = mixEnabledItems.reduce((s, it) => s + num(it.weight), 0);

  const mixSegments: MixSegment[] = [];
  const mixLegend: MixLegend[] = [];
  let cIdx = 0;
  items.forEach((it) => {
    if (!it.enabled || mixTotalW <= 0 || num(it.weight) <= 0) return;
    const sharePct = (num(it.weight) / mixTotalW) * 100;
    const color = MIX_COLORS[cIdx % MIX_COLORS.length];
    cIdx++;
    mixSegments.push({ width: sharePct.toFixed(1) + "%", color });
    const shortName = String(it.name || "")
      .replace(/\s*\(.*\)/, "")
      .slice(0, 10);
    mixLegend.push({ color, text: shortName + " " + Math.round(sharePct) + "%" });
  });

  const itemReadouts: ItemReadout[] = items.map((it) => {
    const rec = itemRecPct(it, mesoPrice, feeMul, effBonusPct);
    const recCls = rec >= 80 ? "high" : rec >= 70 ? "mid" : "low";
    const wNum = Number(it.weight);
    const wVal = Math.max(0, Math.min(100, Number.isFinite(wNum) ? wNum : 0));
    const weightPct = wVal + "%";
    let shareText = "0%";
    let meta: ItemMeta;

    if (it.enabled && mixTotalW > 0 && num(it.weight) > 0 && num(it.cash) > 0) {
      const share = num(it.weight) / mixTotalW;
      const allocWon = mixSpendTarget * share;
      const autoQty = Math.max(0, Math.round(allocWon / num(it.cash)));
      const estEok = (allocWon / num(it.cash)) * num(it.priceEok) * feeMul;
      shareText = Math.round(share * 100) + "%";
      meta = { kind: "active", autoQty, allocWon, estEok };
    } else {
      shareText = "0%";
      meta = { kind: "text", text: it.enabled ? "비중을 올려 주세요" : "비교만 하는 중 (계산 제외)" };
    }

    return { rec, recCls, weightPct, shareText, meta };
  });

  return {
    left,
    amt: { hyun: amtH, culture: amtC, book: amtB, nexon: amtN, custom: amtCustom },
    pay: { hyun: payH, culture: payC, book: payB, nexon: payN, custom: payCustom },
    save: { hyun: saveH, culture: saveC, book: saveB, nexon: saveN, custom: saveCustom },
    amtH,
    allocated,
    overflow,
    giftSave,
    cashPayTotal,
    spendTarget,
    recoveryVal,
    totalNetEok,
    calcRecRate,
    cardBonusCredit,
    purchaseCreditPts,
    totalCreditPts,
    cQty,
    cRemPts,
    cNetEok,
    cRawWon,
    creditVal,
    cUnitWon,
    spentCreditPts,
    creditCounts,
    creditPicks,
    netFinal,
    effTotalRec,
    effBonusPct,

    heroTargetLabel,
    heroPct,
    heroNeeded,
    heroBarScale,
    heroNote,
    heroRealPay: won(cashPayTotal),
    heroRecRate: effTotalRec + "%",
    heroNetFinal: won(netFinal),

    routeTags,
    routeMeta,
    routeRows,

    creditEstTag:
      heldCreditPts > 0
        ? "총 " + comma(totalCreditPts) + "P"
        : "예상 " + comma(totalCreditPts) + "P",
    creditTotalPtsText: comma(totalCreditPts) + "P",
    creditMesoEokText: cNetEok.toFixed(2),
    creditWonText: won(cRawWon),
    creditUnitText: cUnitWon.toFixed(2) + "원/P",

    sumNeed: won(needed),
    sumGiftSave: minusValue(giftSave),
    sumCardSave: minusValue(saveH),
    sumRecovery: minusValue(recoveryVal),
    sumCreditVal: minusValue(creditVal),
    sumMesoNetText: totalNetEok.toFixed(2) + "억",
    sumCreditPtsText: comma(earnedCreditPts) + "P",
    sumNetFinal: won(netFinal),
    sumBadge,

    mixHasAny: mixEnabledItems.length > 0,
    mixCount: mixEnabledItems.length,
    mixSpendTargetText: won(mixSpendTarget),
    mixSegments,
    mixLegend,
    itemReadouts,
  };
}

export interface AutoAllocArgs {
  activeTier: number;
  currentCash: number;
  hyunPlan: HyunPlan;
  routeState: Record<RouteId, string>;
  used: Record<RouteId, number>;
  rates: Record<RouteId, number>;
  customCap: number;
  perfMet: boolean;
  creditClaimed: boolean;
}

export function computeAutoAllocate(args: AutoAllocArgs): {
  aH: number;
  aC: number;
  aB: number;
  aN: number;
  aCustom: number;
} {
  const { activeTier, currentCash, hyunPlan, routeState, used, rates, customCap, perfMet, creditClaimed } =
    args;
  let rem = Math.max(0, activeTier - currentCash);
  let aH = 0;
  let aC = 0;
  let aB = 0;
  let aN = 0;
  let aCustom = 0;
  let leftH = leftLimitOf("hyun", routeState, used, hyunPlan, customCap);
  const leftC = leftLimitOf("culture", routeState, used, hyunPlan, customCap);
  const leftB = leftLimitOf("book", routeState, used, hyunPlan, customCap);
  const leftN = leftLimitOf("nexon", routeState, used, hyunPlan, customCap);
  const leftCustom = leftLimitOf("custom", routeState, used, hyunPlan, customCap);

  if (perfMet && !creditClaimed && leftH > 0 && rem > 0) {
    const usedH = routeState.hyun !== "done" ? used.hyun : 0;
    const needForCredit = Math.max(0, 50000 - usedH);
    if (needForCredit > 0) {
      const take = Math.min(rem, Math.min(leftH, needForCredit));
      aH += take;
      leftH -= take;
      rem -= take;
    }
  }

  const candidates = [
    { id: "culture" as RouteId, rate: rates.culture, left: leftC },
    { id: "book" as RouteId, rate: rates.book, left: leftB },
    { id: "nexon" as RouteId, rate: rates.nexon, left: leftN },
    { id: "hyun" as RouteId, rate: perfMet ? rates.hyun : 0, left: leftH },
    { id: "custom" as RouteId, rate: rates.custom, left: leftCustom },
  ].sort((x, y) => y.rate - x.rate);

  candidates.forEach((c) => {
    if (rem <= 0 || c.left <= 0 || c.rate <= 0) return;
    const take = Math.min(rem, c.left);
    if (c.id === "culture") aC += take;
    else if (c.id === "book") aB += take;
    else if (c.id === "nexon") aN += take;
    else if (c.id === "hyun") aH += take;
    else if (c.id === "custom") aCustom += take;
    rem -= take;
  });

  return { aH, aC, aB, aN, aCustom };
}
