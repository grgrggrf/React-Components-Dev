import { useState } from "react";
import { Input, InputNumber, Pagination, Select, Switch } from "antd";
import { CheckOutlined, CopyOutlined, ShoppingCartOutlined } from "@ant-design/icons";
import { landingImage, type LandingAction, type LandingBlock, type LandingPageProps } from "./landing";
import { ApplicationForm } from "./ApplicationForm";
import s from "./AppBlocks.module.css";

type Props = Pick<LandingPageProps, "slots" | "onSubmit"> & {
  block: LandingBlock;
  brand: string;
  act: (event: LandingAction) => void;
  search?: { id: string; keyword: string; revision: number };
};
type Send = (type: LandingAction["type"], index: number, value?: string, data?: LandingAction["data"]) => void;
type Widget = { block: LandingBlock; send: Send };
function Product({ block, send }: Widget) {
  const { product, images = [], texts } = block;
  const [image, setImage] = useState(0);
  const [choice, setChoice] = useState(0);
  const [amount, setAmount] = useState(1);
  if (!product) return null;
  const { price, stock, variants } = product;
  const variant = variants[choice] ?? variants[0];
  const quantity = Math.min(stock, amount);
  const order = { variant, quantity, price, total: Math.round(price * 100) * quantity / 100 };
  return <section className={s.product}>
    <div>
      <img className={s.photo} src={landingImage(images[image] ?? images[0])} draggable={false} alt={texts[0]} />
      <div className={s.thumbs}>{images.map((img, i) => <button type="button" key={i} aria-label={"商品图 " + (i + 1)}
        aria-pressed={image === i} onClick={() => setImage(i)}><img src={landingImage(img)} alt="" draggable={false} /></button>)}</div>
    </div>
    <div className={s.details}>
      <h2 data-landing-text={0}>{texts[0]}</h2>
      <p data-landing-text={1}>{texts[1]}</p>
      <strong className={s.price}>¥ {price.toFixed(2)}</strong>
      <div className={s.options}>{variants.map((v, i) => <button type="button" key={i}
        aria-pressed={variant === v} onClick={() => setChoice(i)}>{v}</button>)}</div>
      <div className={s.line}>数量<InputNumber<number> aria-label="购买数量" min={1} max={Math.max(1, stock)}
        disabled={!stock} precision={0} value={quantity || 1} onChange={n => setAmount(Math.max(1, n ?? 1))} />
        <small>{stock ? "库存 " + stock + " 件" : "暂时缺货"}</small></div>
      <div className={s.line}>
        <button type="button" className={s.secondary} disabled={!stock} onClick={() => send("cart", 0, texts[2], order)}>
          <ShoppingCartOutlined /><span data-landing-text={2}>{texts[2]}</span></button>
        <button type="button" className={s.primary} disabled={!stock} onClick={() => send("buy", 1, texts[3], order)}>
          <span data-landing-text={3}>{texts[3]}</span></button>
      </div>
    </div>
  </section>;
}

function Results({ block, send, keyword }: Widget & { keyword: string }) {
  const [term, setTerm] = useState(keyword);
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("default");
  const [page, setPage] = useState(1);
  if (!block.results) return null;
  const { items, pageSize, columns } = block.results;
  const categories = [...new Set(items.map(it => it.category).filter(Boolean))];
  const filtered = items.filter(it => (!category || it.category === category) &&
    [it.title, it.category, it.note].join(" ").toLowerCase().includes(term.trim().toLowerCase()));
  if (sort === "name") filtered.sort((a,b) => a.title.localeCompare(b.title, "zh"));
  const current = Math.min(page, Math.ceil(filtered.length / pageSize) || 1);
  return <section className={s.details}>
    <h2 data-landing-text={0}>{block.texts[0]}</h2>
    <div data-landing-field="1"><Input type="search" allowClear aria-label="搜索结果关键词" placeholder={block.texts[1]}
      value={term} onChange={e => { setTerm(e.target.value); setPage(1); }} /></div>
    <div className={s.options}>{["", ...categories].map(value => <button type="button" key={value} aria-pressed={category === value}
      onClick={() => { setCategory(value); setPage(1); }}>{value || "全部"}</button>)}
      <small>共 {filtered.length} 条</small>
      <Select aria-label="结果排序" value={sort} options={[{ value: "default", label: "推荐顺序" }, { value: "name", label: "标题排序" }]}
        onChange={value => { setSort(value); setPage(1); }} /></div>
    {filtered.length ? <div className={s.cards} style={{ gridTemplateColumns: "repeat(auto-fill,minmax(max(min(100%,170px),calc((100% - " + ((columns - 1) * 14) + "px)/" + columns + ")),1fr))" }}>
      {filtered.slice((current - 1) * pageSize, current * pageSize).map((item, i) =>
        <button type="button" key={i} onClick={() => send("result", 0, item.title, { ...item })}>
          <img src={landingImage(item.image)} alt="" draggable={false} />
          <strong>{item.title}</strong><small>{item.category} · {item.note}</small>
        </button>)}
    </div> : !items.length ? <div role="status" className={s.empty}>暂无可浏览的内容</div>
      : <div role="status" className={s.empty}>没有符合条件的内容
      <button type="button" className={s.secondary} onClick={() => { setTerm(""); setCategory(""); setPage(1); }}>清除筛选</button></div>}
    <Pagination size="small" current={current} total={filtered.length} pageSize={pageSize} showSizeChanger={false}
      hideOnSinglePage onChange={setPage} />
  </section>;
}

function Profile({ block, send, slots, brand }: Widget & Pick<Props,"slots" | "brand">) {
  const [tab, setTab] = useState(2);
  const [saved, setSaved] = useState(["灯塔值班室", "松林里的清晨", "山海之间"]);
  const [notify, setNotify] = useState(true);
  const Avatar = slots?.avatar, History = slots?.history;
  const { texts } = block;
  return <section className={s.details}>
    <div className={s.user}>
      {Avatar && <Avatar size={58} name={texts[0]} userId={block.id} source="initials" background={brand} color="#fff" />}
      <div><h2 data-landing-text={0}>{texts[0]}</h2><p data-landing-text={1}>{texts[1]}</p></div>
    </div>
    <div className={s.options}>{texts.slice(2).map((title,i) => <button type="button" key={i}
      aria-pressed={tab === i + 2} data-landing-text={i+2} onClick={() => setTab(i + 2)}>{title}</button>)}</div>
    {tab === 2 && (saved.length ? saved.map((title,i) => <div key={title} className={s.saved}>
      <button type="button" onClick={() => send("history", 0, title)}>{title}</button>
      <button type="button" onClick={() => setSaved(saved.toSpliced(i,1))}>取消收藏</button>
    </div>) : <div className={s.empty}>还没有收藏内容</div>)}
    {tab === 3 && (History ? <History scope={block.id} onOpen={e => send("history", 0, e.title, { href: e.href })} /> : "暂无浏览记录")}
    {tab === 4 && <div className={s.line}>接收更新提醒<Switch aria-label="接收更新提醒" checked={notify} onChange={setNotify} /></div>}
  </section>;
}

function CodeSample({ block }: { block: LandingBlock }) {
  const [result, show] = useState("复制示例");
  async function copy() {
    try { await navigator.clipboard.writeText(block.texts[1]); show("已复制"); }
    catch { show("请手动复制"); }
  }
  return <section className={s.code}>
    <div className={s.line}><strong data-landing-text={0}>{block.texts[0]}</strong>
      <button type="button" onClick={copy}>{result === "已复制" ? <CheckOutlined /> : <CopyOutlined />}{result}</button></div>
    <pre data-landing-text={1}>{block.texts[1]}</pre>
  </section>;
}

export function AppBlock({ block, slots, brand, act, search, onSubmit }: Props) {
  const { texts, kind } = block;
  const send: Send = (type, index, value = texts[index], data) => act({ block, type, index, value, data });
  const Auth = slots?.auth, Peer = slots?.peer, Support = slots?.support, Assistant = slots?.assistant;
  const chat = { height: block.height ?? 560, accent: brand, userName: texts[1] };
  const query = search?.id === block.id ? search : undefined;
  return <div className={s.widget} data-landing-widget={kind}>
    {kind === "product" && <Product block={block} send={send} />}
    {kind === "results" && <Results key={query?.revision} block={block} send={send} keyword={query?.keyword ?? ""} />}
    {kind === "profile" && <Profile block={block} send={send} slots={slots} brand={brand} />}
    {kind === "form" && block.form && <ApplicationForm block={block} form={block.form} slots={slots} brand={brand}
      onSubmit={onSubmit} done={() => send("submit", 0, texts[4])} />}
    {kind === "auth" && <div data-landing-field="0" className={s.auth}>
      {Auth ? <Auth preset={block.preset ?? "paper"} brand={texts[0]} loginTitle={texts[1]} registerTitle={texts[2]}
        onDone={() => send("auth", 0, texts[0])} /> : "请提供登录注册插槽"}
    </div>}
    {kind === "chat" && <div data-landing-field="0">
      {block.chat === "peer" && Peer ? <Peer {...chat} /> : block.chat === "assistant" && Assistant
        ? <Assistant {...chat} assistantName={texts[0]} /> : Support
          ? <Support {...chat} title={texts[0]} /> : "请提供对应的聊天插槽"}
    </div>}
    {kind === "code" && <CodeSample block={block} />}
  </div>;
}
