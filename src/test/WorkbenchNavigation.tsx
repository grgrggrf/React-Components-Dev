import { useWorkbenchText } from "../components/WorkbenchLanguage/text";
import { HeaderLanguage } from "../components/WorkbenchLanguage/Provider";
import { useEffect, useMemo, useRef, useState } from "react";
import { PresetsTrigger } from "../components/WorkbenchPresets/WorkbenchPresets";
import { Link, useNavigate } from "react-router";
import {
  CommonIcon,
  SearchInput,
  ThemeToggle,
  useAppTheme,
} from "../uiComponents";
import { createSearchIndex } from "../utils/search/createSearchIndex";
import {
  categoryColors,
  showcaseCatalog,
  type ShowcaseEntry,
} from "../routes/showcaseCatalog";

const categories = (
  Object.keys(categoryColors) as ShowcaseEntry["category"][]
).filter((category) =>
  showcaseCatalog.some((item) => item.category === category),
);
const brandLink = showcaseCatalog.some((item) => item.path === "/theme")
  ? "/theme"
  : "/";

export default function WorkbenchNavigation({
  active,
}: {
  active: ShowcaseEntry;
}) {
  const t = useWorkbenchText();
  const index = useMemo(
    () =>
      createSearchIndex(showcaseCatalog, {
        getText: (item) => item.label,
        getAliases: (item) => [
          t(item.label),
          t(item.category),
          item.path.slice(1),
          item.category,
          ...(item.aliases ?? []),
        ],
      }),
    [t],
  );
  const { mode, settings, setMode } = useAppTheme();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("全部");
  const [query, setQuery] = useState("");
  const header = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const matches = index
    .search(query, Infinity)
    .filter((item) => category === "全部" || item.category === category);
  const groups = categories
    .map((name) => ({
      name,
      items: matches.filter((item) => item.category === name),
    }))
    .filter((group) => group.items.length);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !header.current?.contains(event.target)
      )
        setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  function finishSelection() {
    setCategory("全部");
    setQuery("");
    close();
  }

  return (
    <header
      ref={header}
      className="rounded-[var(--app-radius)] border border-app-border bg-app-surface"
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          close();
        }
      }}
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        )
          setOpen(false);
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(13rem,1fr)_minmax(0,1fr)]">
        <Link
          to={brandLink}
          aria-label={
            t("组件工作台") + (brandLink === "/theme" ? " · " + t("主题") : "")
          }
          onClick={() => setOpen(false)}
          className="inline-flex w-fit items-center gap-2 font-semibold text-app-heading"
        >
          <CommonIcon name="site-workbench" size={24} />
          {t("组件工作台")}
        </Link>
        <div
          className="order-last w-full min-w-0 lg:order-none"
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={(event) => {
            if (
              event.key === "ArrowDown" &&
              open &&
              groups.length &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              header.current
                ?.querySelector<HTMLAnchorElement>("#workbench-directory a")
                ?.focus();
            }
          }}
        >
          <SearchInput
            value={query}
            ariaLabel={t("搜索组件名称、拼音或英文")}
            placeholder={t("搜索组件名称、拼音或英文")}
            enableShortcut
            onShortcutOpen={() => {
              setCategory("全部");
              setOpen(true);
            }}
            onChange={(value) => {
              setQuery(value);
              setCategory("全部");
              setOpen(true);
            }}
            onSearch={() => {
              const first = groups[0]?.items[0];
              if (open && first) {
                finishSelection();
                navigate(first.path);
              }
            }}
          />
        </div>
        <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">
          <HeaderLanguage onOpen={() => setOpen(false)} />
          <PresetsTrigger onOpen={() => setOpen(false)} />
          <button
            type="button"
            ref={trigger}
            aria-expanded={open}
            aria-controls="workbench-directory"
            onClick={() => setOpen(!open)}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-app-border px-3 text-sm aria-expanded:bg-app-selected aria-expanded:text-app-primary"
          >
            <CommonIcon name="plugin" size={16} />
            {t("组件")}
            <CommonIcon
              name="chevron-down"
              size={16}
              className={open ? "rotate-180" : undefined}
            />
          </button>
          <ThemeToggle
            {...settings.toggle}
            showLabel={false}
            mode={mode}
            onChange={setMode}
          />
          {settings.toggle.showLabel !== false && (
            <span>{t(mode === "dark" ? "黑夜" : "白天")}</span>
          )}
        </div>
      </div>
      <nav
        id="workbench-directory"
        aria-label={t("组件目录")}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="border-t border-app-divider px-3 py-5 sm:px-5">
            <div className="flex items-baseline gap-3">
              <h2 className="text-xl font-semibold text-app-heading">
                {t("组件目录")}
              </h2>
              <span role="status" className="text-xs text-app-secondary">
                {t(query.trim() ? "找到" : "共")} {matches.length} {t("个入口")}
              </span>
            </div>
            <div
              role="group"
              aria-label={t("按用途分类")}
              className="my-4 flex flex-wrap gap-1"
            >
              {["全部", ...categories].map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={name === category}
                  onClick={() => {
                    setQuery("");
                    setCategory(name);
                  }}
                  className="min-h-10 cursor-pointer rounded-lg px-3 text-sm text-app-secondary hover:bg-app-page aria-pressed:bg-app-heading aria-pressed:text-app-surface"
                >
                  {t(name)}
                </button>
              ))}
            </div>
            <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {groups.map(({ name, items }) => (
                <section key={name} aria-label={t(name)}>
                  <h3 className="mb-1 flex items-center gap-2 text-xs font-semibold text-app-secondary">
                    <span
                      className="size-1.5 rounded-full"
                      style={{ backgroundColor: categoryColors[name] }}
                    />
                    {t(name)}
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-1">
                    {items.map((item) => (
                      <Link
                        key={item.path}
                        to={item.path}
                        aria-current={active === item ? "page" : undefined}
                        onClick={(event) => {
                          if (
                            !event.ctrlKey &&
                            !event.metaKey &&
                            !event.shiftKey &&
                            !event.altKey
                          )
                            finishSelection();
                        }}
                        className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm hover:bg-app-page aria-[current=page]:bg-app-selected aria-[current=page]:font-semibold aria-[current=page]:text-app-primary"
                      >
                        <span
                          className="grid size-7 shrink-0 place-items-center rounded-lg"
                          style={{
                            color: categoryColors[name],
                            backgroundColor: `color-mix(in srgb, ${categoryColors[name]} 12%, var(--app-surface))`,
                          }}
                        >
                          <CommonIcon name={item.icon} size={16} />
                        </span>
                        {t(item.label)}
                        {active === item && (
                          <CommonIcon
                            name="check"
                            size={14}
                            className="ml-auto"
                          />
                        )}
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </div>
            {!groups.length && (
              <p className="py-4 text-app-secondary">
                {t("未找到组件，请更换关键词。")}
              </p>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
