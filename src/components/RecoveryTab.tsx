import { useState } from "react";
import type { CSSProperties } from "react";
import type { Derived } from "../lib/calc";
import { CREDIT_PRESETS, MVP_ITEM_PRESETS } from "../lib/constants";
import { comma, num, won } from "../lib/format";
import type { CreditItem, FormKey, FormState, Item } from "../types";
import { ItemVisual } from "./ItemVisual";

function WeightInput({
  value,
  disabled,
  locked,
  label,
  onCommit,
  onToggleLock,
}: {
  value: number;
  disabled: boolean;
  locked: boolean;
  label: string;
  onCommit: (value: number) => void;
  onToggleLock: () => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const parsed = draft.trim() === "" ? 0 : Number(draft);
    setDraft(null);
    if (Number.isFinite(parsed)) {
      onCommit(Math.max(0, Math.min(100, Math.round(parsed))));
    }
  };

  return (
    <span className="mix-weight-edit">
      <span className="mix-weight-label">비중</span>
      <input
        className="mix-weight-num"
        type="number"
        inputMode="numeric"
        min="0"
        max="100"
        step="1"
        value={draft !== null ? draft : String(value)}
        disabled={disabled}
        aria-label={`${label} 비중`}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
      <span className="mix-weight-unit">%</span>
      <button
        type="button"
        className={`weight-lock-btn${locked ? " on" : ""}`}
        disabled={disabled}
        onClick={onToggleLock}
        aria-pressed={locked}
        aria-label={locked ? `${label} 비중 고정 해제` : `${label} 비중 고정`}
        title={locked ? "비중 고정 해제" : "비중 고정"}
      >
        {locked ? (
          <svg
            viewBox="0 0 24 24"
            width="13"
            height="13"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            width="13"
            height="13"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 7.5-2" />
          </svg>
        )}
      </button>
    </span>
  );
}

type ItemPreset = (typeof MVP_ITEM_PRESETS)[number];
type ItemEditableField = "name" | "cash" | "priceEok" | "weight";

interface RecoveryTabProps {
  active: boolean;
  form: FormState;
  derived: Derived;
  items: Item[];
  creditItems: CreditItem[];
  auctionFee: number;
  pickerOpen: boolean;
  setField: (key: FormKey, value: string) => void;
  onFeeChange: (fee: number) => void;
  onTogglePicker: () => void;
  onAddPreset: (preset: ItemPreset) => void;
  onAddCustom: () => void;
  onItemChange: (idx: number, field: ItemEditableField, value: string) => void;
  onToggleEnabled: (idx: number, checked: boolean) => void;
  onToggleItemLock: (idx: number, locked: boolean) => void;
  onDeleteItem: (idx: number) => void;
  onEqualMix: () => void;
  onSortRec: () => void;
  onCreditItemChange: (idx: number, field: "name" | "cost" | "priceEok", value: string) => void;
  onCreditToggle: (idx: number, checked: boolean) => void;
  onAddCreditItem: () => void;
  onDeleteCreditItem: (idx: number) => void;
}

export function RecoveryTab({
  active,
  form,
  derived,
  items,
  creditItems,
  auctionFee,
  pickerOpen,
  setField,
  onFeeChange,
  onTogglePicker,
  onAddPreset,
  onAddCustom,
  onItemChange,
  onToggleEnabled,
  onToggleItemLock,
  onDeleteItem,
  onEqualMix,
  onSortRec,
  onCreditItemChange,
  onCreditToggle,
  onAddCreditItem,
  onDeleteCreditItem,
}: RecoveryTabProps) {
  const includeCreditRecovery = form.includeCreditRecovery === "true";
  const hasEnabledCreditItem = creditItems.some((it) => it.enabled);

  return (
    <div className={`tab-panel${active ? "" : " hidden"}`} id="tab-recovery">
      <section className="card">
        <div className="card-title">
          <span>회수율 자동 계산 (옥션 · 크레딧)</span>
          <span className="card-sub">직접 입력 불필요</span>
        </div>

        <div className="field-grid" style={{ marginTop: 0 }}>
          <div className="field">
            <label htmlFor="mesoPrice">1억 메소당 시세 (원)</label>
            <div className="input-wrap">
              <input
                id="mesoPrice"
                type="number"
                inputMode="numeric"
                min="0"
                step="50"
                placeholder="1600"
                value={form.mesoPrice}
                onChange={(e) => setField("mesoPrice", e.target.value)}
              />
              <span className="suffix">원</span>
            </div>
          </div>
          <div className="field">
            <label>경매장 판매 수수료</label>
            <div className="seg two" id="feeSeg">
              <button
                type="button"
                data-fee="3"
                className={auctionFee === 3 ? "active" : ""}
                onClick={() => onFeeChange(3)}
              >
                3% (실버+)
              </button>
              <button
                type="button"
                data-fee="5"
                className={auctionFee === 5 ? "active" : ""}
                onClick={() => onFeeChange(5)}
              >
                5% (일반)
              </button>
            </div>
          </div>
        </div>

        <div style={{ height: 12 }}></div>

        {/* Mode A: Comparison + Check & Weight Mix */}
        <div id="itemsPanel" style={{ marginTop: 12 }}>
          <div className="mix-toolbar">
            <div className="mix-status" id="mixStatus">
              {derived.mixHasAny ? (
                <>
                  선택 <strong>{derived.mixCount}개</strong> · 배분 기준{" "}
                  <strong>{derived.mixSpendTargetText}</strong>
                </>
              ) : (
                <>
                  선택 <strong>0개</strong> · 쓸 템을 체크해 주세요
                </>
              )}
            </div>
            <div className="mix-actions">
              <button type="button" className="mix-btn" id="equalMixBtn" onClick={onEqualMix}>
                균등 분배
              </button>
              <button type="button" className="mix-btn" id="sortRecBtn" onClick={onSortRec}>
                회수율 순
              </button>
            </div>
          </div>
          <div className="mix-bar" id="mixBar">
            {derived.mixSegments.map((seg, i) => (
              <div
                key={i}
                className="mix-seg"
                style={{ width: seg.width, background: seg.color }}
              />
            ))}
          </div>
          <div className="mix-legend" id="mixLegend">
            {derived.mixLegend.map((leg, i) => (
              <span key={i} className="mix-leg-item">
                <span className="mix-leg-dot" style={{ background: leg.color }}></span>
                {leg.text}
              </span>
            ))}
          </div>

          <div className="route-list" id="itemList">
            {items.map((item, idx) => {
              const readout = derived.itemReadouts[idx];
              if (!readout) return null;
              return (
                <div
                  key={idx}
                  className={`item-row${item.enabled ? "" : " off"}`}
                  data-idx={idx}
                >
                  <div className="item-head">
                    <div className="item-title-wrap">
                      <input
                        className="item-chk"
                        type="checkbox"
                        data-idx={idx}
                        data-f="enabled"
                        checked={item.enabled}
                        aria-label="계산 포함"
                        onChange={(e) => onToggleEnabled(idx, e.target.checked)}
                      />
                      <ItemVisual name={item.name} />
                      {item.preset ? (
                        <span className="item-preset-name" title={item.name}>
                          {item.name}
                        </span>
                      ) : (
                        <input
                          className="item-name-input"
                          type="text"
                          data-idx={idx}
                          data-f="name"
                          value={item.name}
                          placeholder="아이템 이름"
                          onChange={(e) => onItemChange(idx, "name", e.target.value)}
                        />
                      )}
                    </div>
                    <span className={`rec-badge ${readout.recCls}`} data-rec-badge>
                      {readout.rec.toFixed(1)}%
                    </span>
                    <button
                      type="button"
                      className="del-btn"
                      data-del={idx}
                      onClick={() => onDeleteItem(idx)}
                    >
                      삭제
                    </button>
                  </div>
                  <div className="item-prices-two">
                    <div className="field-sm">
                      <label>개당 캐시</label>
                      <div className="input-wrap">
                        {item.preset ? (
                          <div className="item-fixed-value">{comma(num(item.cash))}</div>
                        ) : (
                          <input
                            className="in-card"
                            type="number"
                            inputMode="numeric"
                            data-idx={idx}
                            data-f="cash"
                            value={String(item.cash)}
                            onChange={(e) => onItemChange(idx, "cash", e.target.value)}
                          />
                        )}
                        <span className="suffix">원</span>
                      </div>
                    </div>
                    <div className="field-sm">
                      <label>판매가 (개당)</label>
                      <div className="input-wrap">
                        <input
                          className="in-card"
                          type="number"
                          inputMode="decimal"
                          step="0.05"
                          data-idx={idx}
                          data-f="priceEok"
                          value={String(item.priceEok)}
                          onChange={(e) => onItemChange(idx, "priceEok", e.target.value)}
                        />
                        <span className="suffix">억</span>
                      </div>
                    </div>
                  </div>
                  <div className="mix-slider-row">
                    <div className="mix-slider-top">
                      <WeightInput
                        value={item.enabled ? num(item.weight) : 0}
                        disabled={!item.enabled}
                        locked={item.locked}
                        label={item.name.trim() || "아이템"}
                        onCommit={(v) => onItemChange(idx, "weight", String(v))}
                        onToggleLock={() => onToggleItemLock(idx, !item.locked)}
                      />
                      <span data-mix-meta>
                        {readout.meta.kind === "active" ? (
                          <>
                            자동 <strong>{comma(readout.meta.autoQty)}개</strong> (
                            {won(readout.meta.allocWon)}) · 실수령{" "}
                            <strong>{readout.meta.estEok.toFixed(2)}억</strong>
                          </>
                        ) : (
                          readout.meta.text
                        )}
                      </span>
                    </div>
                    <input
                      className="mix-range"
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      data-idx={idx}
                      data-f="weight"
                      value={item.enabled ? String(item.weight) : "0"}
                      disabled={!item.enabled}
                      style={{ "--pct": readout.weightPct } as CSSProperties}
                      onChange={(e) => onItemChange(idx, "weight", e.target.value)}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            className="ghost-btn"
            id="addItemBtn"
            style={{ width: "100%", marginTop: 10 }}
            onClick={onTogglePicker}
          >
            {pickerOpen ? "닫기" : "+ 비교할 후보템 추가"}
          </button>
          <div className={`picker-menu${pickerOpen ? "" : " hidden"}`} id="itemPickerMenu">
            {MVP_ITEM_PRESETS.map((p, i) => (
              <button key={i} type="button" className="picker-opt" onClick={() => onAddPreset(p)}>
                <ItemVisual name={p.name} small />
                <span className="p-text">
                  <span className="p-name">{p.name}</span>
                  <span className="p-sub">{p.sub}</span>
                </span>
              </button>
            ))}
            <button type="button" className="picker-opt custom" onClick={onAddCustom}>
              + 직접 입력하기
            </button>
          </div>
        </div>

        <div className="divider" style={{ margin: "14px 0" }}></div>

        {/* Maple Credit 5% Item Recovery */}
        <div className="route-row credit-card" id="creditCardRow">
          <div className="route-head">
            <div className="route-name">
              메이플크레딧 5% 회수 <span className="tag" id="creditEstTag">{derived.creditEstTag}</span>
            </div>
            <label
              className="route-switch-wrap"
              htmlFor="includeCreditRecovery"
              aria-label="크레딧 회수 반영"
            >
              <input
                id="includeCreditRecovery"
                type="checkbox"
                style={{ display: "none" }}
                checked={includeCreditRecovery}
                onChange={(e) => setField("includeCreditRecovery", String(e.target.checked))}
              />
              <span
                className={`route-switch${includeCreditRecovery ? " on" : ""}`}
                id="creditSwitchVisual"
              ></span>
            </label>
          </div>
          <div id="creditItemWrap" className={includeCreditRecovery ? "" : "hidden"}>
            <div className="credit-held-row">
              <div className="credit-held-label">
                <label htmlFor="heldCredit">보유 크레딧</label>
                <span className="credit-held-hint">체감 비용 할인 제외</span>
              </div>
              <div className="input-wrap">
                <input
                  id="heldCredit"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1000"
                  placeholder="0"
                  className="in-card"
                  value={form.heldCredit}
                  onChange={(e) => setField("heldCredit", e.target.value)}
                />
                <span className="suffix">P</span>
              </div>
            </div>
            <div className="credit-table" id="creditItemsTable">
              <div className="credit-row credit-row-head" aria-hidden="true">
                <span>아이템</span>
                <span className="credit-col-label">가격 (P)</span>
                <span className="credit-col-label">판매가 (억)</span>
                <span className="credit-col-pick">배분</span>
              </div>
              {creditItems.map((item, idx) => {
                const preset = CREDIT_PRESETS.find((p) => p.name === item.name && !item.custom);
                const displayName = item.custom
                  ? item.name.trim() || "직접 입력"
                  : preset
                    ? preset.label
                    : item.name;
                const picked = derived.creditCounts[idx] ?? 0;
                const costId = `creditCost${idx}`;
                const priceId = `creditPrice${idx}`;
                return (
                  <div
                    key={`credit-${idx}`}
                    className={`credit-row credit-item-row${item.enabled ? "" : " off"}${picked > 0 ? " picked" : ""}`}
                    data-credit-name={item.name}
                  >
                    <div className="credit-item-name-cell">
                      <input
                        className="item-chk credit-chk"
                        type="checkbox"
                        checked={item.enabled}
                        aria-label={`${displayName} 계산 포함`}
                        onChange={(e) => onCreditToggle(idx, e.target.checked)}
                      />
                      {preset ? <img src={preset.img} alt="" /> : null}
                      {item.custom ? (
                        <input
                          type="text"
                          className="credit-name-input"
                          placeholder="아이템 이름"
                          aria-label="직접 입력 아이템 이름"
                          value={item.name}
                          disabled={!item.enabled}
                          onChange={(e) => onCreditItemChange(idx, "name", e.target.value)}
                        />
                      ) : (
                        <span className="credit-item-name" title={item.name}>
                          {displayName}
                        </span>
                      )}
                    </div>
                    <div className="credit-cell-input credit-cell-cost">
                      {item.custom ? (
                        <div className="input-wrap">
                          <input
                            id={costId}
                            type="number"
                            inputMode="numeric"
                            min="1"
                            step="100"
                            className="in-card"
                            aria-label={`${displayName} 크레딧 가격`}
                            placeholder="가격"
                            value={item.cost}
                            disabled={!item.enabled}
                            onChange={(e) => onCreditItemChange(idx, "cost", e.target.value)}
                          />
                          <span className="suffix">P</span>
                        </div>
                      ) : (
                        <div className="credit-fixed-cost" aria-label={`${displayName} 크레딧 가격`}>
                          <span>{comma(num(item.cost))}</span>
                          <span className="credit-fixed-unit">P</span>
                        </div>
                      )}
                    </div>
                    <div className="credit-cell-input credit-cell-price">
                      <div className="input-wrap">
                        <input
                          id={priceId}
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="0.1"
                          className="in-card"
                          aria-label={`${displayName} 판매가`}
                          placeholder="0"
                          value={item.priceEok}
                          disabled={!item.enabled}
                          onChange={(e) => onCreditItemChange(idx, "priceEok", e.target.value)}
                        />
                        <span className="suffix">억</span>
                      </div>
                    </div>
                    <div className="credit-pick-cell">
                      {picked > 0 ? (
                        <span className="credit-pick-badge">최적 {picked}개</span>
                      ) : null}
                      {item.custom ? (
                        <button
                          type="button"
                          className="del-btn credit-delete-btn"
                          onClick={() => onDeleteCreditItem(idx)}
                          aria-label={`${displayName} 삭제`}
                        >
                          삭제
                        </button>
                      ) : picked <= 0 ? (
                        <span className="credit-pick-none">–</span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              className="custom-add-btn credit-add-btn"
              id="addCreditItemBtn"
              onClick={onAddCreditItem}
            >
              + 직접 입력 아이템 추가
            </button>
            <div
              className={`credit-pick-line${derived.creditPicks.length > 0 ? "" : " empty"}`}
              id="creditOptimalBox"
            >
              {derived.creditPicks.length > 0 ? (
                <>
                  <span className="credit-pick-label">최적 배분</span>
                  {derived.creditPicks.map((p, i) => (
                    <span key={`${p.name}-${i}`} className="credit-pick">
                      {i > 0 ? <span className="credit-pick-sep">·</span> : null}
                      {p.label} <strong>{p.count}개</strong>
                    </span>
                  ))}
                </>
              ) : creditItems.length === 0 ? (
                "아이템을 추가해 주세요."
              ) : hasEnabledCreditItem ? (
                "체크한 아이템의 판매가를 입력하면 최적 조합을 계산합니다."
              ) : (
                "계산에 포함할 아이템을 체크해 주세요."
              )}
            </div>
            <div className="credit-foot">
              <span id="creditQtyLine">
                최적 구매 <strong>{derived.cQty}개</strong> · 사용{" "}
                <strong>{comma(derived.spentCreditPts)}P</strong> · 잔여{" "}
                <strong>{comma(derived.cRemPts)}P</strong>
              </span>
              <span id="creditMesoLine">
                실수령 <strong>{derived.creditMesoEokText}억</strong> →{" "}
                <strong id="creditWonVal">{derived.creditWonText}</strong>
              </span>
            </div>
          </div>
          <div className="credit-sub-meta">
            <span id="creditTotalPts">{derived.creditTotalPtsText}</span>
            <span id="creditUnitWon">{derived.creditUnitText}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
