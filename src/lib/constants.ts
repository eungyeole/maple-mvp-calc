import type { FormState, HyunPlan, Item } from "../types";

export const PREFIX = "mvp_calc_";
export const CAP = 200000;

export const TIER_NAMES: Record<number, string> = {
  150000: "브론즈",
  300000: "실버",
  600000: "골드",
  900000: "다이아",
  1500000: "레드",
  2500000: "블랙",
};

export const TIER_CHIPS = [
  { value: 150000, label: "브론즈", sub: "15만", img: "img/mvp_bronze.png", alt: "MVP 브론즈" },
  { value: 300000, label: "실버", sub: "30만", img: "img/mvp_silver.png", alt: "MVP 실버" },
  { value: 600000, label: "골드", sub: "60만", img: "img/mvp_gold.png", alt: "MVP 골드" },
  { value: 900000, label: "다이아", sub: "90만", img: "img/mvp_dia.png", alt: "MVP 다이아" },
  { value: 1500000, label: "레드", sub: "150만", img: "img/mvp_red.png", alt: "MVP 레드" },
  { value: 2500000, label: "블랙", sub: "250만", img: "img/mvp_black.png", alt: "MVP 블랙" },
];

export interface HyunPlanInfo {
  label: string;
  cap: number;
  rate: number;
  overRate: number;
  perf: string;
  capText: string;
  maxSave: string;
  bonusText: string;
}

export const HYUN_PLANS: Record<HyunPlan, HyunPlanInfo> = {
  none: { label: "없음", cap: 0, rate: 0, overRate: 0, perf: "없음", capText: "0원", maxSave: "0원", bonusText: "0" },
  normal: { label: "일반", cap: 200000, rate: 5, overRate: 0, perf: "30만", capText: "20만", maxSave: "1만", bonusText: "5,000" },
  plus50: { label: "Plus 50만↑", cap: 285714, rate: 7, overRate: 1.2, perf: "50만", capText: "28.6만", maxSave: "2만", bonusText: "5,000 / 70만↑ 20,000" },
  plus100: { label: "Plus 100만↑", cap: 714286, rate: 7, overRate: 1.2, perf: "100만", capText: "71.4만", maxSave: "5만", bonusText: "5,000 / 70만↑ 20,000" },
};

export const MIX_COLORS = ["var(--key)", "var(--green)", "#64748B", "var(--amber)", "#94A3B8", "#475569", "#78716C"];

export const DEFAULT_ITEMS: Item[] = [
  { name: "플래티넘 카르마의 가위", cash: 5900, qty: 10, priceEok: 2.3, enabled: true, locked: false, preset: true, weight: 10 },
  { name: "메이플 로얄 스타일", cash: 2200, qty: 10, priceEok: 0.85, enabled: true, locked: false, preset: true, weight: 10 },
];

export const MVP_ITEM_PRESETS = [
  { name: "위습의 원더베리 (1개)", cash: 5400, priceEok: 3.1, sub: "5,400원 · 단품" },
  { name: "위습의 원더베리 (11개 세트)", cash: 54000, priceEok: 34.0, sub: "54,000원 · 묶음 (개당 ~4,909원)" },
  { name: "메이플 로얄 스타일 (1개)", cash: 2200, priceEok: 1.25, sub: "2,200원 · 단품" },
  { name: "메이플 로얄 스타일 (10개)", cash: 22000, priceEok: 12.5, sub: "22,000원 · 10개 묶음 (개당 2,200원)" },
  { name: "메이플 로얄 스타일 (20개)", cash: 44000, priceEok: 25.0, sub: "44,000원 · 20개 묶음 (개당 2,200원)" },
  { name: "메이플 로얄 스타일 (45개)", cash: 99000, priceEok: 56.25, sub: "99,000원 · 45개 묶음 (개당 2,200원)" },
  { name: "루나 크리스탈", cash: 3900, priceEok: 1.35, sub: "3,900원 · 원더 블랙 합성" },
  { name: "프리미엄 마스터피스", cash: 1900, priceEok: 0.7, sub: "1,900원 · 코디 합성용" },
  { name: "플래티넘 카르마의 가위", cash: 5900, priceEok: 2.3, sub: "5,900원 · 상시 스테디셀러" },
  { name: "프리미엄 헤어 쿠폰", cash: 5500, priceEok: 1.9, sub: "5,500원 · 로얄 헤어" },
  { name: "프리미엄 성형 쿠폰", cash: 3500, priceEok: 1.2, sub: "3,500원 · 로얄 성형" },
  { name: "심연의 서큘레이터", cash: 4900, priceEok: 1.6, sub: "4,900원 · 어빌리티" },
  { name: "추가옵션 전승 스크롤", cash: 49000, priceEok: 29.5, sub: "49,000원 · 고액 고회수" },
  { name: "잠재능력 전승 스크롤", cash: 99000, priceEok: 55.0, sub: "99,000원 · 고액 고회수" },
];

export const CREDIT_PRESETS = [
  { name: "프라임 에디 큐브", cost: 24000, img: "img/prime_addi.png", label: "프라임 에디", costLabel: "24,000P" },
  { name: "프라임 큐브", cost: 12000, img: "img/prime_cube.png", label: "프라임 큐브", costLabel: "12,000P" },
  { name: "플래티넘 카르마의 가위", cost: 5900, img: "img/psok.png", label: "플카가", costLabel: "5,900P" },
  { name: "위습의 원더베리", cost: 5400, img: "img/wonderberry.png", label: "원더베리", costLabel: "5,400P" },
  { name: "심연의 서큘레이터", cost: 4900, img: "img/circulator.png", label: "심연 서큘", costLabel: "4,900P" },
  { name: "메이플 로얄 스타일", cost: 2200, img: "img/royal_style.png", label: "로얄스타일", costLabel: "2,200P" },
];

export const DEFAULTS: Record<keyof FormState, string> = {
  tier: "1500000",
  currentCash: "0",
  mesoPrice: "1600",
  auctionFee: "3",
  recMode: "items",
  recoveryRate: "75",
  includeCreditRecovery: "true",
  heldCredit: "0",
  state_hyun: "open",
  hyunPlan: "normal",
  used_hyun: "0",
  amtHyun: "200000",
  rateHyun: "5",
  perfMet: "true",
  creditClaimed: "false",
  state_nexon: "open",
  used_nexon: "0",
  amtNexon: "200000",
  rateNexon: "5.72",
  state_culture: "open",
  used_culture: "0",
  amtCulture: "200000",
  rateCulture: "6.5",
  state_book: "open",
  used_book: "0",
  amtBook: "200000",
  rateBook: "6.5",
  state_custom: "open",
  customAdded: "false",
  customName: "",
  customCap: "200000",
  used_custom: "0",
  rateCustom: "0",
};
