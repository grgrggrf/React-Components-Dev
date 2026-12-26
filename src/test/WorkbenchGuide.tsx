import { useWorkbenchText } from "../components/WorkbenchLanguage/text";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { CommonIcon } from "../uiComponents/CommonIcon";
import { FloatingActionButton } from "../uiComponents/FloatingActionButton/FloatingActionButton";

const size = 52;
const inset = 16;

export default function WorkbenchGuide({ path, navigation }: {
  path: string;
  navigation: RefObject<HTMLElement | null>;
}) {
  const label = useWorkbenchText()("组件开发指南");
  const [closed, setClosed] = useState(false);
  const boundary = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const header = navigation.current;
    const area = boundary.current;
    if (closed || !header || !area) return;

    // 目录会展开、换行并随页面滚走。只更新拖动容器，不让工作台跟随滚动重新渲染。
    const resize = () => {
      const top = Math.max(0, Math.ceil(header.getBoundingClientRect().bottom));
      area.style.top = `max(${top}px, env(safe-area-inset-top, 0px))`;
      // 目录占满屏幕时暂时收起。只观察导航，避免反复通知自身的尺寸变化。
      area.style.visibility = area.clientHeight < size + inset * 2 ? "hidden" : "";
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(header);
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", resize, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", resize);
    };
  }, [closed, navigation]);

  if (closed) return null;

  function openGuide() {
    const url = new URL(
      import.meta.env.BASE_URL + "docs/ui-components/index.html",
      window.location.href,
    );
    url.searchParams.set("route", path);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div ref={boundary} className="pointer-events-none fixed z-50 print:hidden"
      style={{ left: "env(safe-area-inset-left, 0px)", right: "env(safe-area-inset-right, 0px)",
        bottom: "env(safe-area-inset-bottom, 0px)" }}>
      <FloatingActionButton
        scope="container"
        size={size}
        inset={inset}
        snapToEdge
        defaultPosition={{ x: 1, y: 0.8 }}
        label={label}
        tooltip={label}
        badgeColor="#d12b48"
        backgroundColor="var(--app-button)"
        color="var(--app-button-text)"
        icon={<CommonIcon name="book-open" size={25} />}
        onClick={openGuide}
        onClose={() => setClosed(true)}
      />
    </div>
  );
}
