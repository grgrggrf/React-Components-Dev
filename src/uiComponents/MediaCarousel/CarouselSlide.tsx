import { ResourceImage } from "../../shared/network/ResourceImage";
import { resolveHttpUrl } from "../../utils/resolveHttpUrl/resolveHttpUrl";
import type { CarouselItem } from "./types";
import styles from "./MediaCarousel.module.css";

export function itemLink(href?: string) {
  // 轮播链接保留相对路径，让浏览器根据页面的 base 地址执行跳转。
  const baseUrl = globalThis.document?.baseURI ?? "https://carousel.invalid/";
  return resolveHttpUrl(href, { baseUrl }) ? href : undefined;
}

export function CarouselSlide({ item, eager }: { item: CarouselItem; eager: boolean }) {
  const href = itemLink(item.href);
  return <article className={styles.slide} data-fit={item.fit ?? "cover"} style={{ backgroundColor: item.backgroundColor }}>
    {item.image
      ? <ResourceImage key={item.image} operation="加载轮播图片" className={styles.photo} src={item.image} alt={item.alt ?? ""} loading={eager ? "eager" : "lazy"}
          draggable={false} fallback={retry => <span className={styles.placeholder} style={{zIndex:2,pointerEvents:"none"}}><button type="button" style={{pointerEvents:"auto"}} onClick={retry}>图片加载失败，点击重试</button></span>} />
      : <span className={styles.placeholder} role="img" aria-label={item.alt || "图片暂不可用"}>图片暂不可用</span>}
    <div className={styles.shade} />
    {(item.category || item.title || item.description) && <div className={styles.caption}>
      {item.category && <span className={styles.category}>{item.category}</span>}
      {item.title && <strong>{item.title}</strong>}
      {item.description && <span className={styles.description}>{item.description}</span>}
    </div>}
    {href && <a href={href} className={styles.slideLink} aria-label={item.title || item.alt || "查看详情"} tabIndex={-1} />}
  </article>;
}
