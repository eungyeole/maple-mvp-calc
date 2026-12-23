export type HyunPlan = "none" | "normal" | "plus50" | "plus100";
export type RouteId = "hyun" | "nexon" | "culture" | "book" | "custom";
export type Tab = "plan" | "recovery" | "summary";

export interface Item {
  name: string;
  cash: number | string;
  priceEok: number | string;
  qty: number | string;
  enabled: boolean;
  locked: boolean;
  preset: boolean;
  weight: number | string;
}

export interface FormState {
  tier: string;
  currentCash: string;
  mesoPrice: string;
  auctionFee: string;
  recMode: string;
  recoveryRate: string;
  includeCreditRecovery: string;
  heldCredit: string;
  state_hyun: string;
  hyunPlan: string;
  used_hyun: string;
  amtHyun: string;
  rateHyun: string;
  perfMet: string;
  creditClaimed: string;
  state_nexon: string;
  used_nexon: string;
  amtNexon: string;
  rateNexon: string;
  state_culture: string;
  used_culture: string;
  amtCulture: string;
  rateCulture: string;
  state_book: string;
  used_book: string;
  amtBook: string;
  rateBook: string;
  state_custom: string;
  customAdded: string;
  customName: string;
  customCap: string;
  used_custom: string;
  rateCustom: string;
}

export type FormKey = keyof FormState;
export type PersistValue = string | number | boolean;

export interface CreditItem {
  name: string;
  cost: string;
  priceEok: string;
  enabled: boolean;
  custom: boolean;
}
