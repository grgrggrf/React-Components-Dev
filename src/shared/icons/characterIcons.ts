import animeDeepseek from "./characters/anime-deepseek.png";
import animeDeepseekUnselected from "./characters/anime-deepseek-unselected.webp";
import animeChatgpt from "./characters/anime-chatgpt.png";
import animeChatgptUnselected from "./characters/anime-chatgpt-unselected.webp";
import animeClaude from "./characters/anime-claude.webp";
import animeClaudeUnselected from "./characters/anime-claude.png";
import animeDoubao from "./characters/anime-doubao.webp";
import animeDoubaoUnselected from "./characters/anime-doubao-unselected.webp";
import animeGemini from "./characters/anime-gemini.webp";
import animeGeminiUnselected from "./characters/anime-gemini-unselected.webp";
import animeQwen from "./characters/anime-qwen.webp";
import animeQwenUnselected from "./characters/anime-qwen-unselected.webp";
import animeKimi from "./characters/anime-kimi.webp";
import animeKimiUnselected from "./characters/anime-kimi-unselected.webp";
import animeGlm from "./characters/anime-glm.webp";
import animeGlmUnselected from "./characters/anime-glm-unselected.webp";
import animeGrok from "./characters/anime-grok.webp";
import animeGrokUnselected from "./characters/anime-grok-unselected.webp";
import animeMistral from "./characters/anime-mistral.webp";
import animeMistralUnselected from "./characters/anime-mistral-unselected.webp";
import chibiDeepseek from "./characters/chibi-deepseek.png";
import chibiDeepseekUnselected from "./characters/chibi-deepseek-unselected.webp";
import chibiChatgpt from "./characters/chibi-chatgpt.png";
import chibiChatgptUnselected from "./characters/chibi-chatgpt-unselected.webp";
import chibiClaude from "./characters/chibi-claude.webp";
import chibiClaudeUnselected from "./characters/chibi-claude.png";
import chibiDoubao from "./characters/chibi-doubao.webp";
import chibiDoubaoUnselected from "./characters/chibi-doubao-unselected.webp";
import chibiGemini from "./characters/chibi-gemini.webp";
import chibiGeminiUnselected from "./characters/chibi-gemini-unselected.webp";
import chibiQwen from "./characters/chibi-qwen.webp";
import chibiQwenUnselected from "./characters/chibi-qwen-unselected.webp";
import chibiKimi from "./characters/chibi-kimi.webp";
import chibiKimiUnselected from "./characters/chibi-kimi-unselected.webp";
import chibiGlm from "./characters/chibi-glm.webp";
import chibiGlmUnselected from "./characters/chibi-glm-unselected.webp";
import chibiGrok from "./characters/chibi-grok.webp";
import chibiGrokUnselected from "./characters/chibi-grok-unselected.webp";
import chibiMistral from "./characters/chibi-mistral.webp";
import chibiMistralUnselected from "./characters/chibi-mistral-unselected.webp";

export const characterIcons = [
  { name: "anime-deepseek", group: "anime", label: "DeepSeek · 蓝鲸少女",
    description: "蓝发鲸娘伸手招呼或双手交叠，深蓝裙侧露出鲸尾", src: animeDeepseek, unselectedSrc: animeDeepseekUnselected },
  { name: "anime-chatgpt", group: "anime", label: "ChatGPT · 白龙娘",
    description: "银白龙娘舒展淡紫双翼，安静时双手收拢", src: animeChatgpt, unselectedSrc: animeChatgptUnselected },
  { name: "anime-claude", group: "anime", label: "Claude · 读书少女",
    description: "铜红长发少女选中时放低精装书，未选中时抱书", src: animeClaude, unselectedSrc: animeClaudeUnselected },
  { name: "anime-doubao", group: "anime", label: "豆包 Doubao · 红围巾少女",
    description: "短发女孩轻扶红围巾，未选中时将手背在身后", src: animeDoubao, unselectedSrc: animeDoubaoUnselected },
  { name: "anime-gemini", group: "anime", label: "Gemini · 双星猫娘",
    description: "蓝紫渐变长发、紫金异瞳的猫娘抬手托星", src: animeGemini, unselectedSrc: animeGeminiUnselected },
  { name: "anime-qwen", group: "anime", label: "通义千问 Qwen · 蓝扇少女",
    description: "蓝发少女戴斜礼帽，提圆包，随选中状态开合折扇", src: animeQwen, unselectedSrc: animeQwenUnselected },
  { name: "anime-kimi", group: "anime", label: "Kimi · 白发琴师",
    description: "银白卷发少女佩戴 K 字蝴蝶结，抬手或双手交叠", src: animeKimi, unselectedSrc: animeKimiUnselected },
  { name: "anime-glm", group: "anime", label: "智谱 GLM · 黑尾学者",
    description: "黑发少女佩戴 Z 字发饰，露出白尾尖，翻开或抱起书本", src: animeGlm, unselectedSrc: animeGlmUnselected },
  { name: "anime-grok", group: "anime", label: "Grok · 金发斧手",
    description: "蓝眼金色双马尾少女手持黑金 X 形双刃斧", src: animeGrok, unselectedSrc: animeGrokUnselected },
  { name: "anime-mistral", group: "anime", label: "Mistral · 羽帽少女",
    description: "红色羽饰帽、红金长裙的少女高举或横抱法棍", src: animeMistral, unselectedSrc: animeMistralUnselected },
  { name: "chibi-deepseek", group: "chibi", label: "DeepSeek · 抱鲸尾",
    description: "蓝发鲸娘选中时抱着鲸尾，未选中时双手放在身前", src: chibiDeepseek, unselectedSrc: chibiDeepseekUnselected },
  { name: "chibi-chatgpt", group: "chibi", label: "ChatGPT · 小白龙",
    description: "小白龙娘张开双翼，龙尾绕在脚边", src: chibiChatgpt, unselectedSrc: chibiChatgptUnselected },
  { name: "chibi-claude", group: "chibi", label: "Claude · 扶书少女",
    description: "选中时睁眼扶着书，未选中时闭眼把书抱在胸前", src: chibiClaude, unselectedSrc: chibiClaudeUnselected },
  { name: "chibi-doubao", group: "chibi", label: "豆包 Doubao · 短发豆包",
    description: "短发女孩穿藏蓝裙装，选中时睁眼微笑，未选中时闭眼", src: chibiDoubao, unselectedSrc: chibiDoubaoUnselected },
  { name: "chibi-gemini", group: "chibi", label: "Gemini · 星光猫娘",
    description: "异色瞳猫娘踮脚指向双星，未选中时收拢双手", src: chibiGemini, unselectedSrc: chibiGeminiUnselected },
  { name: "chibi-qwen", group: "chibi", label: "通义千问 Qwen · 小礼帽千问",
    description: "卷发少女戴蓝色小礼帽，持折扇与圆包", src: chibiQwen, unselectedSrc: chibiQwenUnselected },
  { name: "chibi-kimi", group: "chibi", label: "Kimi · 蝴蝶结琴师",
    description: "白发少女佩戴 K 字蝴蝶结，选中时抬手轻点脸颊", src: chibiKimi, unselectedSrc: chibiKimiUnselected },
  { name: "chibi-glm", group: "chibi", label: "智谱 GLM · 捧书学者",
    description: "黑白裙装的学者睁眼读书或闭眼抱书", src: chibiGlm, unselectedSrc: chibiGlmUnselected },
  { name: "chibi-grok", group: "chibi", label: "Grok · 蝠翼斧手",
    description: "小蝠翼少女举起双刃斧或扶着落地的斧柄", src: chibiGrok, unselectedSrc: chibiGrokUnselected },
  { name: "chibi-mistral", group: "chibi", label: "Mistral · 法棍猫娘",
    description: "金发猫娘戴羽饰帽，将法棍揽在怀中", src: chibiMistral, unselectedSrc: chibiMistralUnselected },
] as const;

type CharacterName = (typeof characterIcons)[number]["name"];
export function isCharacterIcon(name: string): name is CharacterName {
  return characterIcons.some(icon => icon.name === name);
}
