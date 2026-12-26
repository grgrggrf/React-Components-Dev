import { useState } from "react";
import { LanguageSwitcher, languageTags, supportedLanguages, type Language, type LanguageSwitcherProps } from "../../uiComponents/LanguageSwitcher";
import coast from "../../shared/language/coast.svg";

const copy = [
  ["山海旅行","日本 · 神奈川","镰仓海岸电车一日游","出发日期","人数","合计","预约体验","预约预览已确认，没有提交订单。"],
  ["Coast Trips","Kanagawa, Japan","Kamakura coastal train day trip","Departure","Guests","Total","Book tour","Preview confirmed. No order was placed."],
  ["山海トラベル","日本・神奈川","鎌倉の海沿いを走る電車の日帰り旅","出発日","人数","合計","体験を予約","予約のプレビューです。実際の注文はありません。"],
  ["산과 바다 여행","일본 · 가나가와","가마쿠라 해안 열차 당일 여행","출발일","인원","합계","예약하기","예약 미리보기입니다. 실제 주문은 접수되지 않았습니다."],
  ["Escapades","Kanagawa, Japon","Une journée en train sur la côte de Kamakura","Départ","Voyageurs","Total","Réserver","Aperçu confirmé. Aucune commande passée."],
  ["Viajes al mar","Kanagawa, Japón","Un día en tren por la costa de Kamakura","Salida","Personas","Total","Reservar","Vista previa confirmada. No se realizó ningún pedido."],
];
export function Travel({ settings }: { settings: LanguageSwitcherProps }) {
  const [lang, set] = useState<Language>(settings.fallback ?? "zh");
  const [count, change] = useState(2);
  const [booked, book] = useState(false);
  const tag = languageTags[lang];
  const [brand, area, trip, departure, guests, total, action, confirmation] = copy[supportedLanguages.indexOf(lang)];
  const price = new Intl.NumberFormat(tag, { style: "currency", currency: "JPY" }).format(6800 * count);
  const date = new Intl.DateTimeFormat(tag, { dateStyle: "long" }).format(new Date(2027, 3, 16));
  return <article lang={tag} style={{ border: "1px solid #8595aa4d", borderRadius: 18, overflowWrap: "anywhere",
    colorScheme: settings.theme === "auto" ? undefined : settings.theme,
    background: "light-dark(white,#192231)", color: "light-dark(#172e4b,#f2f6ff)", padding: "clamp(14px,3%,28px)" }}>
    <header style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14, justifyContent: "space-between" }}>
      <strong style={{ fontSize: 20 }}>{brand}</strong>
      <LanguageSwitcher {...settings} onResolved={(language, origin) => {
        set(language); settings.onResolved?.(language, origin);
      }} />
    </header>
    <img src={coast} alt="" style={{ display: "block", width: "100%", aspectRatio: "2.6", minHeight: 148, objectFit: "cover", borderRadius: 14, margin: "18px 0" }} />
    <small>{area}</small><h2 style={{ fontSize: 22, fontWeight: 650, margin: "6px 0 16px" }}>{trip}</h2>
    <div style={{ display: "flex", gap: 22, flexWrap: "wrap", alignItems: "center" }}>
      <div><small>{departure}</small><br />{date}</div>
      <label>{guests} <select style={{ padding: 6, border: "1px solid #8191a5", borderRadius: 8, background: "Canvas", color: "CanvasText" }}
        value={count} onChange={e => { change(Number(e.target.value)); book(false); }}>
        {[1,2,3,4,5,6].map(n => <option key={n}>{n}</option>)}</select></label>
      <div><small>{total}</small><br /><strong>{price}</strong></div>
      <button type="button" style={{ marginInlineStart: "auto", border: 0, borderRadius: 10, padding: "12px 18px",
        background: settings.accent ?? "#1769e8", color: "white", cursor: "pointer" }} onClick={() => book(true)}>{action}</button>
    </div>
    {booked && <p role="status" style={{ marginTop: 12 }}>{confirmation}</p>}
  </article>;
}
