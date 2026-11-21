import { useMemo, useState } from "react";
import { Button, Input } from "antd";
import { DropdownSelect, Pagination, SearchInput } from "../../uiComponents";
import { iconGroups, searchLibraryIcons } from "../IconLibrary/iconLibraryCatalog";
import { getLibraryIcon, libraryArtwork, readLibraryIcon } from "./libraryArtwork";
import type { IconChoice } from "./libraryArtwork";

const groupOptions = [{ value: "all", label: "全部分类" },
  ...Object.entries(iconGroups).map(([value, group]) => ({ value, label: group.label }))];
const pageSize = 12;

export function IconPicker({ choice, onChange, searchLabel }: { choice?: IconChoice; onChange: (value: IconChoice) => void; searchLabel?: string }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("all");
  const [page, setPage] = useState(1);
  const [paste, setPaste] = useState("");
  const [notice, setNotice] = useState("");
  const matches = useMemo(() => searchLibraryIcons(query).filter(icon => group === "all" || icon.style === group), [query, group]);
  function applyPaste() {
    const value = readLibraryIcon(paste);
    if (!value) { setNotice("未识别图标，请粘贴图标库复制的组件代码或图标标识。"); return; }
    onChange(value);
    setNotice("已应用「" + getLibraryIcon(value.id)?.label + "」");
  }
  return <div className="grid min-w-0 gap-3 rounded-lg border border-app-border p-3">
    <div className="grid items-center gap-2 sm:grid-cols-[minmax(0,1fr)_9rem]">
      <SearchInput value={query} ariaLabel={searchLabel ?? "搜索状态页图标"} placeholder={searchLabel ? "搜索名称、拼音或英文" : "搜索名称、拼音或状态码"}
        onChange={value => { setQuery(value); setPage(1); }} />
      <DropdownSelect aria-label="图标分类" animation="none" options={groupOptions} value={group}
        onChange={value => { if (value) { setGroup(value); setPage(1); } }} />
    </div>
    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-6">
      {matches.slice((page - 1) * pageSize, page * pageSize).map(item =>
        <button type="button" key={item.value} aria-pressed={item.value === choice?.id}
          className="grid min-w-0 cursor-pointer justify-items-center gap-1 rounded-md border border-app-border p-2 text-xs aria-pressed:border-app-primary aria-pressed:bg-app-selected"
          onClick={() => { onChange({ id: item.value }); setNotice(""); }}>
          <span aria-hidden="true" className="grid h-9 place-items-center">{libraryArtwork(item, { id: item.value }, 30).node}</span>
          <span className="max-w-full truncate" title={item.label}>{item.label}</span>
        </button>)}
    </div>
    {matches.length ? <Pagination page={page} pageSize={pageSize} total={matches.length} onPageChange={setPage} /> :
      <p role="status" className="text-sm text-app-secondary">没有匹配的图标</p>}
    <label className="grid gap-1 text-sm">粘贴图标库组件代码
      <Input.TextArea rows={2} value={paste} onChange={e => { setPaste(e.target.value); setNotice(""); }} />
    </label>
    <div className="flex flex-wrap items-center gap-3">
      <Button onClick={applyPaste} disabled={!paste.trim()}>应用图标</Button>
      <span role="status" className="text-xs text-app-secondary">{notice || (choice ? "当前图标 · " + getLibraryIcon(choice.id)?.label : "选择图标以应用")}</span>
    </div>
  </div>;
}
