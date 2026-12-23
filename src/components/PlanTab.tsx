import type { Derived } from "../lib/calc";
import { ROUTE_CAP_IDS } from "../lib/calc";
import { HYUN_PLANS, TIER_CHIPS } from "../lib/constants";
import type { FormKey, FormState, HyunPlan, RouteId } from "../types";

interface RouteConfig {
  id: RouteId;
  title: string;
  img: string;
  imgAlt: string;
  rateLabel: string;
  rateKey: FormKey;
  rateMax: number;
  rateStep: string;
  ratePlaceholder: string;
  saveLabel: string;
}

const ROUTE_CONFIG: RouteConfig[] = [
  {
    id: "culture",
    title: "컬쳐랜드상품권",
    img: "img/pay_culture.png",
    imgAlt: "컬쳐랜드",
    rateLabel: "할인율",
    rateKey: "rateCulture",
    rateMax: 30,
    rateStep: "0.01",
    ratePlaceholder: "6.5",
    saveLabel: "절약",
  },
  {
    id: "book",
    title: "북앤라이프 (도서문화)",
    img: "img/pay_book.png",
    imgAlt: "북앤라이프",
    rateLabel: "할인율",
    rateKey: "rateBook",
    rateMax: 30,
    rateStep: "0.01",
    ratePlaceholder: "6.5",
    saveLabel: "절약",
  },
  {
    id: "nexon",
    title: "넥슨카드",
    img: "img/pay_nexon.png",
    imgAlt: "넥슨카드",
    rateLabel: "할인율",
    rateKey: "rateNexon",
    rateMax: 30,
    rateStep: "0.01",
    ratePlaceholder: "5.72",
    saveLabel: "절약",
  },
  {
    id: "hyun",
    title: "메이플 현대카드",
    img: "img/pay_hyundai.png",
    imgAlt: "메이플 현대카드",
    rateLabel: "적립률",
    rateKey: "rateHyun",
    rateMax: 20,
    rateStep: "0.1",
    ratePlaceholder: "5",
    saveLabel: "캐시적립",
  },
];

interface PlanTabProps {
  active: boolean;
  form: FormState;
  derived: Derived;
  activeTier: number;
  hyunPlan: HyunPlan;
  setField: (key: FormKey, value: string) => void;
  onAddCash: (delta: number) => void;
  onResetCash: () => void;
  onTierChange: (tier: number) => void;
  setRouteState: (id: RouteId, nextState: string) => void;
  applyHyunPlan: (plan: HyunPlan) => void;
  onResetMonth: () => void;
  onAddCustomRoute: () => void;
  onDeleteCustomRoute: () => void;
}

export function PlanTab({
  active,
  form,
  derived,
  activeTier,
  hyunPlan,
  setField,
  onAddCash,
  onResetCash,
  onTierChange,
  setRouteState,
  applyHyunPlan,
  onResetMonth,
  onAddCustomRoute,
  onDeleteCustomRoute,
}: PlanTabProps) {
  const customAdded = form.customAdded === "true";
  const perfMet = form.perfMet === "true";
  const creditClaimed = form.creditClaimed === "true";
  const perfMetLabel =
    hyunPlan === "normal"
      ? "전월 실적 30만 충족 (5% 적립 + 크레딧 대상)"
      : "전월 실적 50만 충족 (7% 적립 + 크레딧 대상)";
  const creditClaimedLabel =
    "이번 달 " + HYUN_PLANS[hyunPlan].bonusText + " 메이플크레딧 이미 챙김";
  const plus100Hidden = hyunPlan === "normal" || hyunPlan === "none";
  const customRow = derived.routeRows.custom;
  const customTag = derived.routeTags.custom;
  const customMeta = derived.routeMeta.custom;

  const handleSwitch = (id: RouteId) => {
    if (id === "hyun" && hyunPlan === "none") return;
    const next = form[`state_${id}` as FormKey] === "done" ? "open" : "done";
    setRouteState(id, next);
  };

  const renderRoute = (cfg: RouteConfig) => {
    const { id } = cfg;
    const capId = ROUTE_CAP_IDS[id];
    const st = form[`state_${id}` as FormKey];
    const rowInfo = derived.routeRows[id];
    const tag = derived.routeTags[id];
    const meta = derived.routeMeta[id];
    const usedKey = `used_${id}` as FormKey;
    const amtKey = `amt${capId}` as FormKey;

    const seg = (
      <div className="seg" data-seg={id}>
        <button
          type="button"
          data-state="open"
          className={st !== "done" && st !== "none" ? "active" : ""}
          onClick={() => setRouteState(id, "open")}
        >
          사용 가능
        </button>
        <button
          type="button"
          data-state="done"
          className={st === "done" ? "active" : ""}
          onClick={() => setRouteState(id, "done")}
        >
          한도 완료
        </button>
      </div>
    );

    const controls = (
      <div className={`route-controls${rowInfo.isOff ? " hidden" : ""}`} id={`ctrl${capId}`}>
        <div className={`field-sm${rowInfo.isOff ? " hidden" : ""}`} id={`usedWrap${capId}`}>
          <label htmlFor={`used${capId}`}>이번 달 사용액</label>
          <div className="input-wrap">
            <input
              id={`used${capId}`}
              type="number"
              inputMode="numeric"
              min="0"
              max={id === "hyun" ? undefined : 200000}
              step="10000"
              placeholder="0"
              className="in-card"
              value={form[usedKey]}
              onChange={(e) => setField(usedKey, e.target.value)}
            />
            <span className="suffix">원</span>
          </div>
        </div>
        <div className="field-sm amt-hidden">
          <label htmlFor={`amt${capId}`}>추가 충전 계획</label>
          <div className="input-wrap">
            <input
              id={`amt${capId}`}
              type="number"
              inputMode="numeric"
              min="0"
              step="10000"
              placeholder="200000"
              className="in-card"
              value={form[amtKey]}
              onChange={(e) => setField(amtKey, e.target.value)}
            />
            <span className="suffix">원</span>
          </div>
        </div>
        <div className="field-sm">
          <label htmlFor={`rate${capId}`}>{cfg.rateLabel}</label>
          <div className="input-wrap">
            <input
              id={`rate${capId}`}
              type="number"
              inputMode="decimal"
              min="0"
              max={cfg.rateMax}
              step={cfg.rateStep}
              placeholder={cfg.ratePlaceholder}
              className="in-card"
              value={form[cfg.rateKey]}
              onChange={(e) => setField(cfg.rateKey, e.target.value)}
            />
            <span className="suffix">%</span>
          </div>
        </div>
      </div>
    );

    const metaRow = (
      <div className="route-meta">
        <span>
          자동 배정 <strong>{meta.payText}</strong>
        </span>
        <span>
          {cfg.saveLabel} <strong>{meta.saveText}</strong>
        </span>
      </div>
    );

    const hyunChecks =
      id === "hyun" ? (
        <>
          <label className="check-row">
            <input
              id="perfMet"
              type="checkbox"
              checked={perfMet}
              onChange={(e) => setField("perfMet", String(e.target.checked))}
            />
            <span id="perfMetLabel">{perfMetLabel}</span>
          </label>
          <label className={`check-row${plus100Hidden ? " hidden" : ""}`} id="plus100Wrap">
            <input
              id="plus100"
              type="checkbox"
              checked={hyunPlan === "plus100"}
              onChange={(e) => {
                if (hyunPlan !== "normal") {
                  applyHyunPlan(e.target.checked ? "plus100" : "plus50");
                }
              }}
            />
            <span>전월 실적 100만 이상 (월 적립 한도 2만 → 5만)</span>
          </label>
          <label className="check-row">
            <input
              id="creditClaimed"
              type="checkbox"
              checked={creditClaimed}
              onChange={(e) => setField("creditClaimed", String(e.target.checked))}
            />
            <span id="creditClaimedLabel">{creditClaimedLabel}</span>
          </label>
        </>
      ) : null;

    return (
      <div
        key={id}
        className={`route-row${rowInfo.isOff ? " is-done" : ""}`}
        data-route={id}
        id={`row${capId}`}
      >
        <div className="route-head">
          <div className="route-name">
            <img className="pay-icon" src={cfg.img} alt={cfg.imgAlt} />
            {cfg.title} <span className={tag.cls} id={`tag${capId}`}>{tag.text}</span>
          </div>
          <div className="route-switch-wrap" onClick={() => handleSwitch(id)}>
            <span className="route-switch-lbl">{rowInfo.switchLabel}</span>
            <button
              type="button"
              className={`route-switch${rowInfo.isOpen ? " on" : ""}`}
              role="switch"
              aria-checked={rowInfo.isOpen}
              aria-label="사용 가능 여부"
            />
          </div>
        </div>

        {id === "hyun" ? (
          <>
            <div className="seg" id="hyunPlanSeg" aria-label="메이플 현대카드 종류">
              <button
                type="button"
                data-plan="normal"
                className={hyunPlan === "normal" ? "active" : ""}
                onClick={() => applyHyunPlan("normal")}
              >
                일반
              </button>
              <button
                type="button"
                data-plan="plus"
                className={hyunPlan === "plus50" || hyunPlan === "plus100" ? "active" : ""}
                onClick={() => applyHyunPlan(hyunPlan === "plus100" ? "plus100" : "plus50")}
              >
                Plus
              </button>
            </div>
            <div id="hyunBody" className={hyunPlan === "none" ? "hidden" : ""}>
              {seg}
              {controls}
              {hyunChecks}
              {metaRow}
            </div>
          </>
        ) : (
          <>
            {seg}
            {controls}
            {metaRow}
          </>
        )}
      </div>
    );
  };

  return (
    <div className={`tab-panel${active ? "" : " hidden"}`} id="tab-plan">
      {/* 1. MVP Target */}
      <section className="card">
        <div className="card-title">
          <span>목표 MVP 등급</span>
          <span className="card-sub">목~수 13주 기준</span>
        </div>
        <div className="chips" id="tierChips">
          {TIER_CHIPS.map((chip) => (
            <button
              key={chip.value}
              type="button"
              className={`chip${activeTier === chip.value ? " active" : ""}`}
              data-tier={chip.value}
              onClick={() => onTierChange(chip.value)}
            >
              <img className="tier-icon" src={chip.img} alt={chip.alt} />
              <span>{chip.label}</span>
              <span className="sub">{chip.sub}</span>
            </button>
          ))}
        </div>

        <div className="field-grid">
          <div className="field field-full">
            <label htmlFor="currentCash">현재 13주 누적 구매액 (사용 기준)</label>
            <div className="input-wrap">
              <input
                id="currentCash"
                type="number"
                inputMode="numeric"
                min="0"
                step="1000"
                placeholder="0"
                value={form.currentCash}
                onChange={(e) => setField("currentCash", e.target.value)}
              />
              <span className="suffix">원</span>
            </div>
            <div className="quick-row">
              <button type="button" className="mini-btn" data-add-cur="100000" onClick={() => onAddCash(100000)}>
                +10만
              </button>
              <button type="button" className="mini-btn" data-add-cur="300000" onClick={() => onAddCash(300000)}>
                +30만
              </button>
              <button type="button" className="mini-btn" data-add-cur="500000" onClick={() => onAddCash(500000)}>
                +50만
              </button>
              <button type="button" className="mini-btn" id="resetCurBtn" onClick={onResetCash}>
                초기화
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Payment Routes */}
      <section className="card">
        <div className="card-title">
          <span>충전 수단</span>
          <button
            type="button"
            className="icon-btn reset-icon-btn"
            id="resetMonthBtn"
            onClick={onResetMonth}
            aria-label="새 달 한도 리셋"
            title="새 달 한도 리셋"
          >
            <svg
              viewBox="0 0 24 24"
              width="17"
              height="17"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m7 21-4.3-4.3a1.98 1.98 0 0 1 0-2.8l9.6-9.6a1.98 1.98 0 0 1 2.8 0l5.6 5.6a1.98 1.98 0 0 1 0 2.8L13 21" />
              <path d="M22 21H7" />
              <path d="m5 11 9 9" />
            </svg>
          </button>
        </div>

        <div className="route-list">
          {ROUTE_CONFIG.map((cfg) => renderRoute(cfg))}
          {customAdded ? (
            <div
              className={`route-row custom-route${customRow.isOff ? " is-done" : ""}`}
              data-route="custom"
              id="rowCustom"
            >
              <div className="route-head">
                <div className="route-name custom-route-name">
                  <input
                    type="text"
                    className="custom-route-input"
                    placeholder="직접 입력"
                    aria-label="직접 입력 충전 수단 이름"
                    value={form.customName}
                    onChange={(e) => setField("customName", e.target.value)}
                  />
                  <span className={customTag.cls} id="tagCustom">{customTag.text}</span>
                </div>
                <button
                  type="button"
                  className="icon-btn icon-btn-danger custom-delete-btn"
                  onClick={onDeleteCustomRoute}
                  aria-label="직접 입력 충전 수단 삭제"
                  title="삭제"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 6h18" />
                    <path d="M8 6V4h8v2" />
                    <path d="M19 6l-1 14H6L5 6" />
                    <path d="M10 11v6M14 11v6" />
                  </svg>
                </button>
              </div>
              <div
                className={`route-controls custom-route-controls${customRow.isOff ? " hidden" : ""}`}
                id="ctrlCustom"
              >
                <div className={`field-sm${customRow.isOff ? " hidden" : ""}`} id="usedWrapCustom">
                  <label htmlFor="usedCustom">이번 달 사용액</label>
                  <div className="input-wrap">
                    <input
                      id="usedCustom"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="10000"
                      placeholder="0"
                      className="in-card"
                      value={form.used_custom}
                      onChange={(e) => setField("used_custom", e.target.value)}
                    />
                    <span className="suffix">원</span>
                  </div>
                </div>
                <div className="field-sm">
                  <label htmlFor="rateCustom">할인율</label>
                  <div className="input-wrap">
                    <input
                      id="rateCustom"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      max="30"
                      step="0.01"
                      placeholder="0"
                      className="in-card"
                      value={form.rateCustom}
                      onChange={(e) => setField("rateCustom", e.target.value)}
                    />
                    <span className="suffix">%</span>
                  </div>
                </div>
                <div className="field-sm custom-limit-field">
                  <label htmlFor="customCap">월 한도</label>
                  <div className="input-wrap">
                    <input
                      id="customCap"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="10000"
                      placeholder="200000"
                      className="in-card"
                      value={form.customCap}
                      onChange={(e) => setField("customCap", e.target.value)}
                    />
                    <span className="suffix">원</span>
                  </div>
                </div>
              </div>
              <div className="route-meta">
                <span>
                  자동 배정 <strong>{customMeta.payText}</strong>
                </span>
                <span>
                  절약 <strong>{customMeta.saveText}</strong>
                </span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="custom-add-btn"
              id="addCustomRouteBtn"
              onClick={onAddCustomRoute}
            >
              + 직접 입력 수단 추가
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
