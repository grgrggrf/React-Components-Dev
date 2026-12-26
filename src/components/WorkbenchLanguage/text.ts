import { useWords } from "../../shared/language/context";
import { words } from "./words";

export function useWorkbenchText() {
  return useWords(words);
}
export function WorkbenchText({ children }: { children: string }) {
  const t = useWorkbenchText();
  return t(children);
}
