import doubao from "../../shared/icons/characters/chibi-doubao.webp";
import claude from "../../shared/icons/characters/chibi-claude.webp";
import gemini from "../../shared/icons/characters/chibi-gemini.webp";
import glm from "../../shared/icons/characters/chibi-glm.webp";
import grok from "../../shared/icons/characters/chibi-grok.webp";
import kimi from "../../shared/icons/characters/chibi-kimi.webp";
import mistral from "../../shared/icons/characters/chibi-mistral.webp";
import qwen from "../../shared/icons/characters/chibi-qwen.webp";
import type { AvatarPreset } from "./types";

export const avatarPresets: readonly AvatarPreset[] = [
  { id: "doubao", src: doubao },
  { id: "claude", src: claude },
  { id: "gemini", src: gemini },
  { id: "glm", src: glm },
  { id: "grok", src: grok },
  { id: "kimi", src: kimi },
  { id: "mistral", src: mistral },
  { id: "qwen", src: qwen },
];

export function accountPreset(userId: string, pool: readonly AvatarPreset[]) {
  let hash = 0;
  for (const char of userId)
    hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  return pool.length ? pool[hash % pool.length] : undefined;
}
