export function ItemVisual({ name, small = false }: { name: string; small?: boolean }) {
  const s = String(name || "");
  const cls = small ? "item-icon-sm" : "item-icon";
  const bCls = small ? "item-badge-sm" : "item-badge";

  const img = (src: string) => <img className={cls} src={src} alt="" />;

  if (s.includes("추가옵션") || s.includes("추옵")) return img("img/extra_transfer.png");
  if (s.includes("잠재") && (s.includes("전승") || s.includes("스크롤"))) return img("img/pot_transfer.png");
  if (s.includes("프라임 에디") || (s.includes("에디") && s.includes("큐브"))) return img("img/prime_addi.png");
  if (s.includes("프라임 큐브") || s.includes("큐브")) return img("img/prime_cube.png");
  if (s.includes("마스터피스")) return img("img/masterpiece.png");
  if (s.includes("루나")) return img("img/luna_crystal.png");
  if (s.includes("원더") || s.includes("베리")) return img("img/wonderberry.png");
  if (s.includes("성형")) return img("img/royal_face.png");
  if (s.includes("헤어") || s.includes("헤쿠")) return img("img/royal_hair.png");
  if (s.includes("로얄")) return img("img/royal_style.png");
  if (s.includes("가위") || s.includes("플카가") || s.includes("카르마")) return img("img/psok.png");
  if (s.includes("서큘")) return img("img/circulator.png");
  return <span className={bCls}>템</span>;
}
