# 메이플 MVP작 계산기 (React + Vite + TypeScript)

기존 단일 파일(`index.html`) 앱을 Vite + React + TypeScript로 마이그레이션한 프로젝트입니다.

## 실행

```bash
npm install
npm run dev      # 개발 서버
npm run build    # 타입 체크 + 프로덕션 빌드 (dist/)
npm run preview  # 빌드 결과 미리보기
```

## 구조

```
index.html                  Vite 엔트리
public/
  img/                      정적 이미지 자산
  legacy.html               기존 단일 파일 백업 (동작 비교용, /legacy.html)
src/
  main.tsx                  React 엔트리
  App.tsx                   상태 관리 및 레이아웃 (히어로/탭/보드)
  styles.css                기존 스타일 그대로 이관
  types.ts                  공용 타입
  lib/
    constants.ts            기본값, 요금제/프리셋 상수
    format.ts               숫자/금액 포맷 유틸
    storage.ts              localStorage 로드/저장 (기존 키 유지)
    calc.ts                 순수 계산 로직 (요약/믹스/자동 배분)
  components/
    PlanTab.tsx             목표 · 수단 탭
    RecoveryTab.tsx         회수 계산 탭
    SummaryTab.tsx          손익 요약 탭
    ItemVisual.tsx          아이템 이름 기반 아이콘 매핑
```

## 마이그레이션 메모

- 기존 `localStorage` 키(`mvp_calc_*`)와 `sessionStorage` 키(`mvp_active_tab`)를 그대로 사용하므로 기존 사용자 데이터가 승계됩니다.
- 기존 사이트의 계산 결과/저장값을 48단계 시나리오로 비교 검증했습니다.
- `public/legacy.html`에서 기존 버전을 그대로 열어 비교할 수 있습니다.
- 정적 배포(`dist/`)만으로 동작하며 백엔드는 필요 없습니다.
