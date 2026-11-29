import type { CommonIconName } from "../../shared/icons/commonIconCatalog";

export const actionNames = { login: "登录", register: "注册账号", sendCode: "获取验证码" };
export const channelNames = {
  password: "邮箱与密码",
  sms: "短信验证码",
  email: "邮箱验证码",
  passkey: "通行密钥",
};
export const challengeNames = {
  point: "顺序点图",
  managed: "托管式验证",
  sequence: "灯阵回放",
  timing: "光轨截停",
  letters: "图片字符码",
};
export const presetNames = {
  landscape: "山岚 · 工作台",
  mobile: "橙信 · 手机短信",
  paper: "纸间 · 邮箱验证",
};
export const visibilityNames = {
  account: "账号（邮箱）",
  phone: "手机号",
  password: "密码及确认密码",
  code: "验证码",
};
export const buttonIcons = {
  none: "无",
  "log-in": "登录",
  "user-plus": "注册",
  send: "发送",
  mail: "信封",
  key: "钥匙",
  "shield-check": "盾牌",
  "arrow-right": "箭头",
  lock: "锁",
  smartphone: "手机",
  user: "用户",
} satisfies Partial<Record<IconGlyphName | "none", string>>;

export type AuthAction = keyof typeof actionNames;
export type AuthMode = Exclude<AuthAction, "sendCode">;
export type AuthChannel = keyof typeof channelNames;
export type AuthPreset = keyof typeof presetNames;
export type ChallengeMethod = keyof typeof challengeNames;
export type VisibilityKey = keyof typeof visibilityNames;
export type IconName = CommonIconName | "none";
export type ToggleStyle = "none" | "icon" | "text" | "both";
export const randomMethods: Exclude<ChallengeMethod, "letters">[] = [
  "point",
  "managed",
  "sequence",
  "timing",
];

export interface AuthPolicy {
  mode: "off" | "fixed" | "random";
  fixed: ChallengeMethod;
  pool: typeof randomMethods;
  placement: "dialog" | "inline";
  mask: boolean;
  maskOpacity: number;
}
export interface ActionStyle {
  label: string;
  icon: IconName;
  side: "left" | "right";
  kind: "solid" | "outline" | "soft";
  bg: string;
  fg: string;
  iconColor: string;
  radius: number;
}
const baseText = {
  brand: "山岚工作台",
  loginTitle: "登录工作台",
  registerTitle: "创建工作台账号",
  emailLabel: "邮箱",
  phoneLabel: "手机号",
  passwordLabel: "密码",
  newPasswordLabel: "设置密码",
  confirmLabel: "确认密码",
  smsCodeLabel: "短信验证码",
  emailCodeLabel: "邮箱验证码",
  emailHint: "name@example.com",
  phoneHint: "11 位手机号",
  passwordHint: "输入密码",
  newPasswordHint: "至少 8 位",
  confirmHint: "再次输入密码",
  smsCodeHint: "6 位验证码",
  emailCodeHint: "6 位验证码",
  demoNote: "本地演示，请使用虚构账号。",
};
export type AuthText = typeof baseText;
export interface AuthConfig {
  preset: AuthPreset;
  initialMode: AuthMode;
  initialChannel: AuthChannel;
  text: AuthText;
  brand: {
    kind: "library" | "symbol" | "none";
    id: string;
    symbol: string;
    size: number;
    color: string;
    quality: "standard" | "hd";
  };
  policies: Record<AuthAction, AuthPolicy>;
  buttons: Record<AuthAction, ActionStyle>;
  validation: {
    look: "inline" | "bubble" | "banner";
    when: "submit" | "blur";
    icon: IconName;
    color: string;
    bg: string;
  };
  visibility: Record<VisibilityKey, { style: ToggleStyle; visible: boolean }>;
  appearance: {
    showLabel: string;
    hideLabel: string;
    forgotPassword: boolean;
    border: "solid" | "dashed" | "dotted" | "none";
    width: number;
    radius: number;
    borderColor: string;
    text: string;
    fieldBg: string;
    fieldIcons: boolean;
    fieldIconColor: string;
    accountIcon: IconName | "auto";
    passwordIcon: IconName;
  };
}
export function createAuthConfig(preset: AuthPreset = "landscape"): AuthConfig {
  function policy(mode: AuthPolicy["mode"], fixed: ChallengeMethod): AuthPolicy {
    return { mode, fixed, pool: [...randomMethods], placement: "dialog", mask: true, maskOpacity: 44 };
  }
  function button(label: string, icon: IconName, kind: ActionStyle["kind"] = "solid"): ActionStyle {
    return { label, icon, kind, side: "left", bg: "", fg: "", iconColor: "", radius: 8 };
  }
  const text = { ...baseText };
  if (preset === "mobile")
    Object.assign(text, { brand: "橙信会员", loginTitle: "会员登录", registerTitle: "创建会员账号" });
  if (preset === "paper")
    Object.assign(text, { brand: "纸间文档", loginTitle: "登录文档空间", registerTitle: "创建文档账号" });
  return {
    preset,
    text,
    initialMode: "login",
    initialChannel: preset === "paper" ? "email" : preset === "mobile" ? "sms" : "password",
    brand: {
      kind: "library",
      id: "common-business-" + { landscape: "mountain", mobile: "speech-bubble", paper: "book-open" }[preset],
      size: 22,
      color: "",
      symbol: "✦",
      quality: "hd",
    },
    policies: {
      login: policy("fixed", "point"),
      register: policy("random", "managed"),
      sendCode: policy("fixed", "managed"),
    },
    buttons: {
      login: button("登录", "log-in"),
      register: button("注册账号", "user-plus"),
      sendCode: button("获取验证码", "send", "outline"),
    },
    validation: { look: "inline", when: "submit", icon: "circle-alert", color: "", bg: "" },
    visibility: {
      account: { style: "none", visible: true },
      phone: { style: "none", visible: true },
      password: { style: "icon", visible: false },
      code: { style: "none", visible: true },
    },
    appearance: {
      showLabel: "显示",
      hideLabel: "隐藏",
      forgotPassword: true,
      border: "solid",
      width: 1,
      radius: 8,
      borderColor: "",
      text: "",
      fieldBg: "",
      fieldIcons: true,
      fieldIconColor: "",
      accountIcon: "auto",
      passwordIcon: "lock",
    },
  };
}
