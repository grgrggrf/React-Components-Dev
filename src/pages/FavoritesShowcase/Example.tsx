import { useId, useState } from "react";
import { CheckCircleFilled, FolderOpenOutlined, RightOutlined } from "@ant-design/icons";
import { Favorites } from "../../uiComponents/Favorites";
import { FavoriteButton } from "../../uiComponents/FavoriteButton";
import { FavoritePicker } from "../../uiComponents/FavoritePicker";
import { createFavoriteMock, favoriteTheme, useFavoriteLibrary, type FavoriteOptions, type FavoriteData,
  type FavoriteWork, type FavoriteFault, type FavoriteSource } from "../../shared/favorites";

export interface ExampleOptions extends FavoriteOptions {
  icon: "star" | "heart" | "bookmark"; showCount: boolean; quick: boolean; batch: boolean; emptyText: string;
}

interface ExampleProps {
  sample: { data: FavoriteData; featured: FavoriteWork; avatar: string };
  options: ExampleOptions;
  view: "detail" | "library";
  initialFolder?: string;
  onNavigate?: (view: "detail" | "library") => void;
  source?: FavoriteSource;
  fault?: FavoriteFault;
  latency?: number;
  guest?: boolean;
}

export function FavoriteExample({ sample, options, view, initialFolder, onNavigate, source, fault, latency, guest }: ExampleProps) {
  const [mock] = useState(() => createFavoriteMock(sample.data, { fault, latency }));
  const [signedIn, login] = useState(!guest);
  const library = useFavoriteLibrary(signedIn && source ? source : mock);
  const pickerId = useId();
  const [localView, setView] = useState(view);
  const current = onNavigate ? view : localView;
  const [work, setWork] = useState(sample.featured);
  const [opened, open] = useState(true);
  const saved = library.data.entries.find(e => e.work.id === work.id);
  function navigate(next: "detail" | "library") {
    if (onNavigate) onNavigate(next);
    else setView(next);
  }
  function detail(item: FavoriteWork) {
    setWork(item); open(true); navigate("detail");
  }
  const showPanel = opened && !library.loading && !library.loadError;
  return <div data-favorite-demo="" className="rc-records" style={favoriteTheme(options)} aria-busy={library.loading || library.saving}>
    {!signedIn ? <div className="fav-login"><strong>登录后使用收藏</strong>
      <p>登录后可以在其他设备同步收藏夹。</p>
      <button type="button" onClick={() => login(true)}>模拟登录</button></div> :
    current === "library" ? <>
      {!onNavigate && <button type="button" className="fav-nav" onClick={() => detail(work)}>返回作品详情</button>}
      <Favorites {...options} library={library} initialFolder={initialFolder} onOpen={detail} onDiscover={() => detail(sample.featured)} />
    </> : <div className="fav-pair" data-open={showPanel}>
      <article className="fav-story" style={{ borderRadius: options.radius }}>
        <div className="fav-image">
          {work.cover && <img alt="" src={work.cover}/>}
          <div><span>{work.id === sample.featured.id ? "原创纪录片" : work.type}</span>
            <b>{work.id === sample.featured.id ? "海岸来信" : work.name}</b>
            {work.id === sample.featured.id && <small>LETTERS FROM THE COAST</small>}</div>
          <time>{work.meta}</time>
        </div>
        <section className="fav-details">
          <h2>{work.name}</h2>
          <small>{work.id === sample.featured.id ? "26.8 万次播放　·　2 天前更新" : work.type + " · " + work.meta}</small>
          <strong><img src={sample.avatar} alt=""/>{work.author}<CheckCircleFilled style={{ color: options.accent }}/></strong>
          {work.id === sample.featured.id && <p>潮水退去以后，海岬上还亮着一盏灯。跟随最后一位守塔人，记录他在岛上的四季。</p>}
          <div className="fav-bottom">
            <FavoriteButton {...options} library={library} work={work} expanded={showPanel} pickerForm={pickerId} onChoose={() => open(!opened)} />
            <button className="fav-nav" type="button" disabled={library.blocked} onClick={() => navigate("library")}>
              <FolderOpenOutlined /> 我的收藏 <RightOutlined /></button>
          </div>
          {saved && <small>已存入 {library.data.folders.filter(f => saved.folderIds.includes(f.id)).map(f => f.name).join("、")}</small>}
        </section>
      </article>
      {showPanel && <div className="fav-picker">
        <FavoritePicker {...options} library={library} work={work} inline formId={pickerId} onClose={() => open(false)} />
      </div>}
    </div>}
    <style>{`
      [data-favorite-demo]{container:favorite-example / inline-size;min-width:0;color:var(--app-text,light-dark(#172237,#f2f6fc));font-family:inherit}
      .fav-pair{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(310px,1fr);gap:18px;align-items:center;max-width:900px;margin:auto}
      .fav-pair[data-open=false]{display:block;max-width:488px}
      .fav-story,.fav-login{overflow:hidden;min-width:0;box-shadow:0 7px 24px #16243b10;border:1px solid var(--app-border,light-dark(#e5eaf1,#323c4e));background:var(--app-surface,light-dark(white,#191e28))}
      .fav-image{position:relative;isolation:isolate;aspect-ratio:16/9;color:#fff7df;background:#233a48;overflow:hidden}
      .fav-image img,.fav-image:after{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
      .fav-image:after{content:"";background:linear-gradient(100deg,#09223970,transparent 68%),linear-gradient(0deg,#03141e55,transparent 42%);z-index:-1}
      .fav-image div{position:absolute;left:7%;top:25%;width:83%}
      .fav-image div span{font-size:11px;letter-spacing:.28em}
      .fav-image div b{display:block;font:500 clamp(26px,4.8cqw,43px)/1.38 "Songti SC",SimSun,serif;letter-spacing:.12em;margin:6px 0 0}
      .fav-image div small{font:10px/1.5 Georgia,serif;letter-spacing:.22em}
      .fav-image time{position:absolute;right:15px;bottom:14px;background:#07142683;color:#fff;font-size:12px;padding:3px 6px;border-radius:5px}
      .fav-details{padding:18px 20px;line-height:1.6;font-size:14px}
      .fav-details h2{margin:0;font-size:19px;font-weight:630}
      .fav-details small,.fav-details p{font-size:13px;color:var(--app-secondary,light-dark(#606d81,#adbacd))}
      .fav-details p{margin:9px 0;line-height:1.85}
      .fav-details strong{margin-top:17px;display:flex;align-items:center;gap:7px}
      .fav-details strong img{width:32px;height:32px;border-radius:50%}
      .fav-bottom{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;border-top:1px solid var(--app-border,#96a4bd55);margin-top:16px;padding:15px 0 4px}
      .fav-login{text-align:center;padding:70px 16px;border-radius:14px}
      .fav-login button,.fav-nav{cursor:pointer;display:inline-flex;gap:5px;align-items:center;min-height:38px;background:transparent;border:0;font-size:13px;color:inherit}
      .fav-login button{background:#2367e9;color:#fff;border-radius:9px;padding-inline:16px}
      @container favorite-example (max-width:660px){
        .fav-pair{display:block;max-width:410px}
        .fav-pair[data-open=true] .fav-details{display:none}
        .fav-pair[data-open=true] .fav-image{height:154px;aspect-ratio:auto}
        .fav-pair[data-open=true] .fav-image div{top:13%}
        .fav-picker{position:relative;margin-top:-24px}
        .fav-details{padding:14px}
      }
    `}</style>
  </div>;
}
