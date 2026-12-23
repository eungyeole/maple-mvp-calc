import type { Derived } from "../lib/calc";

export function SummaryTab({ active, derived }: { active: boolean; derived: Derived }) {
  return (
    <div className={`tab-panel${active ? "" : " hidden"}`} id="tab-summary">
      <section className="card">
        <div className="card-title">
          <span>최종 손익 요약</span>
          <span className={derived.sumBadge.cls} id="sumRecBadge">
            {derived.sumBadge.text}
          </span>
        </div>
        <div className="sum-rows">
          <div className="sum-row">
            <span className="k">목표까지 필요 캐시</span>
            <span className="v" id="sumNeed">{derived.sumNeed}</span>
          </div>
          <div className="sum-row">
            <span className="k">결제 할인</span>
            <span className={derived.sumGiftSave.cls} id="sumGiftSave">{derived.sumGiftSave.text}</span>
          </div>
          <div className="sum-row">
            <span className="k">카드 적립</span>
            <span className={derived.sumCardSave.cls} id="sumCardSave">{derived.sumCardSave.text}</span>
          </div>
          <div className="sum-row">
            <span className="k">
              캐시템 회수 <span className="sum-sub-note" id="sumMesoNet">{derived.sumMesoNetText}</span>
            </span>
            <span className={derived.sumRecovery.cls} id="sumRecovery">{derived.sumRecovery.text}</span>
          </div>
          <div className="sum-row">
            <span className="k">
              크레딧 회수 <span className="sum-sub-note" id="sumCreditPts">{derived.sumCreditPtsText}</span>
            </span>
            <span className={derived.sumCreditVal.cls} id="sumCreditVal">{derived.sumCreditVal.text}</span>
          </div>
          <div className="sum-hero-row">
            <span className="k">최종 체감 비용</span>
            <span className="v" id="sumNetFinal">{derived.sumNetFinal}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
