import { useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import type { CSSProperties, ReactNode, Ref } from "react";
import { Button, Modal } from "antd";
import { useForm } from "react-hook-form";
import { IconGlyph } from "../../shared/icons/IconGlyph";
import { AuthBrand } from "./AuthBrand";
import { ChallengePanel } from "./ChallengePanel";
import type { ManagedProps } from "./ChallengePanel";
import { actionNames, channelNames, createAuthConfig } from "./config";
import type {
  AuthAction,
  AuthChannel,
  AuthConfig,
  AuthMode,
  AuthPolicy,
  AuthText,
  ChallengeMethod,
  IconName,
  VisibilityKey,
} from "./config";
import { useRequest } from "../../shared/network/context";
import type { AuthAdapter, AuthAnswer, AuthChallenge, AuthContext } from "./adapter";
import styles from "./auth.module.css";

type Field = "account" | "password" | "confirm" | "code";
type Values = Record<Field, string>;
const blank: Values = { account: "", password: "", confirm: "", code: "" };
const defaultConfig = createAuthConfig();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isEmail = (v: string) => emailPattern.test(v.trim());
const errText = (e: unknown) => (e instanceof Error ? e.message : "操作失败，请重试。");
function Icon({ name, size = 17 }: { name: IconName; size?: number }) {
  return name === "none" ? null : <IconGlyph name={name} size={size} />;
}
function strategy(policy: AuthPolicy) {
  return JSON.stringify([policy.mode, policy.mode === "random" ? policy.pool : policy.fixed]);
}
interface Request {
  ctx: AuthContext;
  values: Values;
  strategy: string;
  abort: AbortController;
  ticket: string | null;
  trigger: HTMLElement | null;
  busy: boolean;
}
type Panel = { kind: "challenge"; data: AuthChallenge; error: string } | { kind: "device" };
export interface AuthFormHandle {
  focusAction(action: AuthAction): void;
  validate(): Promise<boolean>;
}
export interface AuthFormProps {
  ref?: Ref<AuthFormHandle>;
  config?: AuthConfig;
  adapter: AuthAdapter;
  onSuccess?: (context: AuthContext) => void;
  onViewChange?: (mode: AuthMode, channel: AuthChannel) => void;
  renderManagedChallenge?: (props: ManagedProps) => ReactNode;
  /** 工作台专用。正式使用时省略即可。 */
  demoTools?: boolean;
  onTextChange?: (key: keyof AuthText, value: string) => void;
  onBrandClick?: () => void;
}
export function AuthForm({
  ref,
  config = defaultConfig,
  adapter,
  onSuccess,
  onViewChange,
  renderManagedChallenge,
  demoTools = false,
  onTextChange,
  onBrandClick,
}: AuthFormProps) {
  const run = useRequest();
  const [mode, setMode] = useState(config.initialMode),
    [requestedChannel, setChannel] = useState(config.initialChannel);
  const channel = requestedChannel === "passkey" && !adapter.confirmDevice ? "password" : requestedChannel;
  const form = useForm<Values>({
    defaultValues: blank,
    mode: config.validation.when === "blur" ? "onBlur" : "onSubmit",
    shouldUnregister: true,
  });
  const {
    register,
    trigger,
    getValues,
    setValue,
    reset,
    clearErrors,
    formState: { errors },
  } = form;
  const id = useId(),
    [panel, setPanel] = useState<Panel | null>(null),
    [pending, setPending] = useState(false),
    [working, setWorking] = useState(false);
  const [notice, setNotice] = useState(""),
    [seen, setSeen] = useState<Partial<Record<Field, boolean>>>({});
  const [resetOpen, setResetOpen] = useState(false),
    [resetEmail, setResetEmail] = useState(""),
    [resetError, setResetError] = useState(""),
    [resetDone, setResetDone] = useState(false),
    [resetBusy, setResetBusy] = useState(false);
  const [editing, setEditing] = useState<keyof AuthText | null>(null),
    [draft, setDraft] = useState("");
  const request = useRef<Request | null>(null),
    resetRequest = useRef<AbortController | null>(null);
  const deliveries = useRef(new Map<string, { resendAt: number; demoCode?: string; mode: AuthMode }>());
  const [now, setNow] = useState(Date.now),
    account = form.watch("account") ?? "";
  const otp = channel === "email" || channel === "sms",
    destination = JSON.stringify([channel, account.trim()]);
  const remaining = Math.max(
    0,
    Math.ceil(((deliveries.current.get(destination)?.resendAt ?? 0) - now) / 1000),
  );
  const text = config.text,
    a = config.appearance,
    v = config.validation;
  const fields: Field[] =
    channel === "password"
      ? mode === "register"
        ? ["account", "password", "confirm"]
        : ["account", "password"]
      : otp
        ? ["account", "code"]
        : ["account"];
  const active = request.current,
    policy = active ? config.policies[active.ctx.action] : null;
  const card = useRef<HTMLElement>(null);
  const gateContainer = useRef<HTMLDivElement>(null);
  const gateId = panel?.kind === "challenge" ? panel.data.id : panel?.kind;
  useEffect(() => {
    if (gateId && policy?.placement === "inline") gateContainer.current?.focus();
  }, [gateId, policy?.placement]);
  useImperativeHandle(ref, () => ({
    focusAction(action) {
      switchView(action === "sendCode" ? mode : action, action === "sendCode" && !otp ? "sms" : channel);
      requestAnimationFrame(() =>
        card.current?.querySelector<HTMLButtonElement>('[data-action="' + action + '"]')?.focus(),
      );
    },
    validate: () => trigger(fields, { shouldFocus: true }),
  }));
  useEffect(() => {
    if (!remaining) return;
    const timer = window.setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(timer);
  }, [remaining, now]);
  useEffect(
    () => () => {
      request.current?.abort.abort();
      resetRequest.current?.abort();
    },
    [],
  );
  useEffect(() => {
    setSeen({});
  }, [config.visibility]);
  useEffect(() => {
    cancel(false);
  }, [adapter]);
  useEffect(() => {
    const r = request.current;
    if (r && strategy(config.policies[r.ctx.action]) !== r.strategy) cancel(false);
  }, [config.policies]);
  useEffect(() => {
    if (panel?.kind !== "challenge" || panel.error) return;
    const data = panel.data;
    const timer = window.setTimeout(
      () =>
        setPanel((p) =>
          p?.kind === "challenge" && p.data === data ? { ...p, error: "验证已过期，请换一题。" } : p,
        ),
      Math.max(0, data.expiresAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [panel]);
  function current(r: Request) {
    return request.current === r && !r.abort.signal.aborted;
  }
  function cancel(announce = true) {
    const r = request.current;
    if (!r) return;
    request.current = null;
    r.abort.abort();
    setPending(false);
    setWorking(false);
    setPanel(null);
    if (announce) {
      setNotice("已取消验证，表单内容已保留。");
      requestAnimationFrame(() => r.trigger?.focus());
    }
  }
  function switchView(m: AuthMode, c: AuthChannel) {
    if (m === mode && c === channel) return;
    cancel(false);
    const previous = getValues("account");
    reset({ ...blank, account: (c === "sms") === (channel === "sms") ? previous : "" });
    setSeen({});
    setEditing(null);
    setNotice("");
    setMode(m);
    setChannel(c);
    setNow(Date.now());
    onViewChange?.(m, c);
  }
  function fill() {
    cancel(false);
    const value = channel === "sms" ? "13800138000" : "lin@example.test";
    const entry = deliveries.current.get(JSON.stringify([channel, value]));
    reset({
      account: value,
      password: "DemoPass123",
      confirm: "DemoPass123",
      code: entry?.mode === mode ? (entry.demoCode ?? "") : "",
    });
    setNotice(otp ? "已填入演示账号，可获取验证码。" : "已填入演示资料。");
  }
  async function finish(r: Request, deviceProof?: string) {
    if (!current(r)) return;
    if (r.ctx.channel === "passkey" && !deviceProof) {
      r.busy = false;
      setWorking(false);
      setPanel({ kind: "device" });
      return;
    }
    const signal = r.abort.signal;
    if (r.ctx.action === "sendCode") {
      const result = await run("发送验证码", s => adapter.requestCode(r.ctx, r.ticket, s), { signal });
      if (!current(r)) return;
      deliveries.current.set(JSON.stringify([r.ctx.channel, r.ctx.account]), { ...result, mode: r.ctx.mode });
      setNow(Date.now());
      setValue("code", "");
      cancel(false);
      form.setFocus("code");
      setNotice(
        adapter.demo && result.demoCode
          ? "演示验证码 " + result.demoCode + "，5 分钟内有效。"
          : "验证码已发送。",
      );
    } else {
      await run("提交登录注册", s => adapter.authenticate(
        r.ctx,
        {
          ticket: r.ticket,
          password: channel === "password" ? r.values.password : undefined,
          code: otp ? r.values.code.trim() : undefined,
          deviceProof,
        },
        s,
      ), {signal});
      if (!current(r)) return;
      if (otp) {
        const d = deliveries.current.get(destination);
        if (d) d.demoCode = undefined;
        setValue("code", "");
      }
      cancel(false);
      setNotice((adapter.demo ? "已完成演示" : "已完成") + actionNames[r.ctx.action] + "。");
      onSuccess?.(r.ctx);
    }
  }
  function fail(r: Request, e: unknown) {
    if (!current(r)) return;
    cancel(false);
    setNotice(errText(e) + (r.ctx.action === "sendCode" ? " 请先检查是否已收到验证码，避免重复发送。" : ""));
  }
  async function ask(r: Request, renewMethod?: ChallengeMethod) {
    r.busy = true;
    setWorking(true);
    const policy = config.policies[r.ctx.action];
    const data = await run("获取验证题", s => adapter.createChallenge(
      r.ctx,
      renewMethod ? { ...policy, mode: "fixed", fixed: renewMethod } : policy,
      s,
    ), { signal: r.abort.signal });
    if (!current(r)) return;
    if (!data) {
      await finish(r);
      return;
    }
    r.busy = false;
    setWorking(false);
    setPanel({ kind: "challenge", data, error: "" });
  }
  async function begin(action: AuthAction, button: HTMLElement | null) {
    if (request.current || editing || (action === "sendCode" && remaining)) return;
    const values = getValues(),
      r: Request = {
        ctx: { action, mode, channel, account: (values.account ?? "").trim() },
        values,
        strategy: strategy(config.policies[action]),
        abort: new AbortController(),
        ticket: null,
        trigger: button,
        busy: true,
      };
    request.current = r;
    setNotice("");
    setPending(true);
    try {
      const valid = await trigger(action === "sendCode" ? "account" : fields, { shouldFocus: true });
      if (!current(r)) return;
      if (!valid) {
        cancel(false);
        return;
      }
      await ask(r);
    } catch (e) {
      fail(r, e);
    }
  }
  async function answer(value: AuthAnswer) {
    const r = request.current;
    if (!r || r.busy || panel?.kind !== "challenge" || panel.error) return;
    r.busy = true;
    setWorking(true);
    try {
      r.ticket = await run("验证答案", s => adapter.verifyChallenge(r.ctx, panel.data.id, value, s), {signal: r.abort.signal});
    } catch (e) {
      if (current(r)) {
        setPanel({ ...panel, error: errText(e) });
        r.busy = false;
        setWorking(false);
      }
      return;
    }
    try {
      await finish(r);
    } catch (e) {
      fail(r, e);
    }
  }
  async function device() {
    const r = request.current;
    if (!r || r.busy) return;
    r.busy = true;
    setWorking(true);
    try {
      const proof = await adapter.confirmDevice?.(r.ctx, r.abort.signal);
      if (!proof) throw Error("未完成设备确认。");
      await finish(r, proof);
    } catch (e) {
      fail(r, e);
    }
  }
  function closeReset() {
    resetRequest.current?.abort();
    resetRequest.current = null;
    setResetOpen(false);
    setResetBusy(false);
  }
  async function requestReset() {
    if (resetRequest.current) return;
    if (!isEmail(resetEmail)) {
      setResetError("请输入有效的注册邮箱。");
      return;
    }
    const op = new AbortController();
    resetRequest.current = op;
    setResetBusy(true);
    try {
      await run("重置密码", s => adapter.requestReset(resetEmail.trim(), s), {signal: op.signal});
      if (!op.signal.aborted) setResetDone(true);
    } catch (e) {
      if (!op.signal.aborted) setResetError(errText(e));
    } finally {
      if (resetRequest.current === op) {
        resetRequest.current = null;
        setResetBusy(false);
      }
    }
  }
  function startEdit(key: keyof AuthText) {
    if (!onTextChange || pending) return;
    setDraft(text[key]);
    setEditing(key);
  }
  function editor(key: keyof AuthText) {
    return (
      <input
        className={styles.edit}
        aria-label="编辑文案"
        maxLength={80}
        autoFocus
        value={draft}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          onTextChange?.(key, draft);
          setEditing(null);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter" || e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            if (e.key === "Enter") onTextChange?.(key, draft);
            setEditing(null);
          }
        }}
      />
    );
  }
  function editable(key: keyof AuthText) {
    return editing === key ? editor(key) : <span onDoubleClick={() => startEdit(key)}>{text[key]}</span>;
  }
  function field(name: Field) {
    const stem =
      name === "account"
        ? channel === "sms"
          ? "phone"
          : "email"
        : name === "code"
          ? channel === "sms"
            ? "smsCode"
            : "emailCode"
          : name === "password" && mode === "register"
            ? "newPassword"
            : name;
    const labelKey = (stem + "Label") as keyof AuthText,
      hintKey = (stem + "Hint") as keyof AuthText,
      label = text[labelKey];
    const key: VisibilityKey =
      name === "account" ? (channel === "sms" ? "phone" : "account") : name === "confirm" ? "password" : name;
    const settings = config.visibility[key],
      visible = seen[name] ?? settings.visible;
    const type = visible ? (name === "account" ? (channel === "sms" ? "tel" : "email") : "text") : "password";
    const fieldIcon =
      name === "account"
        ? a.accountIcon === "auto"
          ? channel === "sms"
            ? "smartphone"
            : "mail"
          : a.accountIcon
        : name === "code"
          ? "key"
          : a.passwordIcon;
    const error = errors[name]?.message;
    const registration = register(name, {
      required: "请输入" + label + "。",
      validate(value) {
        if (name === "account")
          return (
            (channel === "sms" ? /^1[3-9]\d{9}$/.test(value.trim()) : isEmail(value)) ||
            (channel === "sms" ? "请输入 11 位中国大陆手机号。" : "请输入有效的邮箱地址。")
          );
        if (name === "confirm") return value === getValues("password") || "两次输入的密码不一致。";
        if (name === "password" && mode === "register") return value.length >= 8 || "密码至少需要 8 位。";
        if (name === "code") return /^\d{6}$/.test(value.trim()) || "验证码应为 6 位数字。";
        return true;
      },
      deps: name === "password" && mode === "register" ? ["confirm"] : undefined,
    });
    return (
      <div className={styles.field} key={name}>
        <label htmlFor={id + name}>{editable(labelKey)}</label>
        <div className={styles.inputRow}>
          <div className={styles.inputShell} data-invalid={!!error}>
            {a.fieldIcons && (
              <span style={{ color: a.fieldIconColor || undefined }}>
                <Icon name={fieldIcon} />
              </span>
            )}
            <input
              {...registration}
              hidden={editing === hintKey}
              id={id + name}
              type={type}
              placeholder={text[hintKey]}
              aria-required="true"
              aria-invalid={!!error}
              aria-describedby={error ? id + name + "-error" : undefined}
              autoComplete={
                name === "account"
                  ? channel === "sms"
                    ? "tel"
                    : "username"
                  : name === "code"
                    ? "one-time-code"
                    : mode === "login"
                      ? "current-password"
                      : "new-password"
              }
              inputMode={
                name === "code" ? "numeric" : channel === "sms" && name === "account" ? "tel" : undefined
              }
              maxLength={name === "code" ? 6 : undefined}
              onDoubleClick={() => startEdit(hintKey)}
              onChange={(e) => {
                cancel(false);
                void registration.onChange(e);
                setNotice("");
                if (name === "account" && otp) {
                  setValue("code", "");
                  clearErrors("code");
                }
                if (errors[name]) void trigger(name);
              }}
            />
            {editing === hintKey && editor(hintKey)}
            {settings.style !== "none" && (
              <button
                type="button"
                className={styles.link}
                aria-label={"显示" + label}
                aria-pressed={visible}
                onClick={() => setSeen((s) => ({ ...s, [name]: !visible }))}
              >
                {settings.style !== "text" && <Icon name={visible ? "eye-off" : "eye"} size={16} />}
                {settings.style !== "icon" && (visible ? a.hideLabel : a.showLabel)}
              </button>
            )}
            {name === "password" && mode === "login" && a.forgotPassword && (
              <button
                type="button"
                className={styles.link}
                onClick={() => {
                  cancel(false);
                  setResetEmail(getValues("account"));
                  setResetError("");
                  setResetDone(false);
                  setResetOpen(true);
                }}
              >
                忘记密码？
              </button>
            )}
          </div>
          {name === "code" && actionButton("sendCode")}
        </div>
        {error && (
          <small
            id={id + name + "-error"}
            className={v.look === "banner" ? styles.sr : styles.error}
            data-look={v.look}
          >
            <Icon name={v.icon} size={14} /> {error}
          </small>
        )}
      </div>
    );
  }
  function actionButton(action: AuthAction) {
    const b = config.buttons[action],
      send = action === "sendCode";
    const icon = (
      <span style={{ color: b.iconColor || undefined }}>
        <Icon name={b.icon} />
      </span>
    );
    return (
      <button
        className={styles.action}
        type={send ? "button" : "submit"}
        data-kind={b.kind}
        data-action={action}
        disabled={pending || (send && remaining > 0)}
        style={{ backgroundColor: b.bg || undefined, color: b.fg || undefined, borderRadius: b.radius }}
        onClick={send ? (e) => void begin(action, e.currentTarget) : undefined}
      >
        {b.side === "left" && icon}
        {send && remaining ? remaining + " 秒后重发" : b.label || actionNames[action]}
        {b.side === "right" && icon}
      </button>
    );
  }
  const variables = {
    "--surface": "light-dark(#fff, #192724)",
    "--muted": "light-dark(#526b62, #b1c2ba)",
    "--line": "light-dark(#c5d3cd, #536a60)",
    "--wash": "light-dark(#f2f6f4, #253530)",
    "--auth-focus": "light-dark(#39796a, #9adebc)",
    "--auth-mobile-brand-bg": "light-dark(#fff0df, #382c26)",
    "--auth-mobile-brand-ink": "light-dark(#99471f, #ffbd98)",
    "--auth-paper-brand-ink": "light-dark(#63508d, #cbbbf1)",
    "--auth-link": "light-dark(var(--accent), #b7d9c9)",
    "--auth-action-ink": "light-dark(var(--accent), #e5ede8)",
    "--auth-error-surface": "light-dark(#fff1ee, #482925)",
    "--auth-rail-marker": "light-dark(#182d28, #f9db83)",
    "--edge": a.borderColor || undefined,
    "--edge-width": a.width + "px",
    "--edge-style": a.border,
    "--radius": a.radius + "px",
    "--ink": a.text || "light-dark(#193731, #ecf4f1)",
    "--field-bg": a.fieldBg || undefined,
    "--error": v.color || "light-dark(#a13c34, #ffaea4)",
    "--error-bg": v.bg || undefined,
    "--shade": policy?.mask ? policy.maskOpacity / 100 : 0,
  } as CSSProperties;
  const gate = panel && active && (
    <div
      className={styles.gate}
      style={variables}
      ref={gateContainer}
      tabIndex={-1}
      role="group"
      aria-label={actionNames[active.ctx.action] + "前验证"}
      onKeyDown={(e) => {
        if (e.key === "Escape") cancel();
      }}
    >
      <div className={styles.heading}>
        <b>{actionNames[active.ctx.action]}前验证</b>
        <button className={styles.link} type="button" onClick={() => cancel()}>
          取消
        </button>
      </div>
      {panel.kind === "device" ? (
        <Button disabled={working} onClick={() => void device()}>
          {adapter.demo ? "使用演示设备确认" : "使用通行密钥确认"}
        </Button>
      ) : (
        <ChallengePanel
          key={panel.data.id}
          challenge={panel.data}
          demo={adapter.demo}
          config={config}
          working={working}
          failure={panel.error}
          renderManaged={renderManagedChallenge}
          onAnswer={answer}
          renew={() => {
            if (!active.busy) void ask(active, panel.data.method).catch((e) => fail(active, e));
          }}
        />
      )}
    </div>
  );
  const maskedInline = Boolean(gate && policy?.placement === "inline" && policy.mask);
  return (
    <article
      ref={card}
      className={styles.card}
      data-preset={config.preset}
      style={variables}
      aria-label={text.brand || "身份验证"}
    >
      <header className={styles.brand}>
        {onBrandClick ? (
          <button type="button" aria-label="更换品牌图标" onClick={onBrandClick}>
            <AuthBrand brand={config.brand} />
          </button>
        ) : (
          <AuthBrand brand={config.brand} />
        )}{" "}
        {editable("brand")}
      </header>
      <div className={styles.body}>
        <div className={styles.modes} inert={maskedInline} role="group" aria-label="表单模式">
          {(["login", "register"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => switchView(m, channel)}>
              {m === "login" ? "登录" : "注册"}
            </button>
          ))}
        </div>
        <div className={styles.heading} inert={maskedInline}>
          <h2>{editable(mode === "login" ? "loginTitle" : "registerTitle")}</h2>
          <select
            aria-label="账号验证方式"
            value={channel}
            onChange={(e) => switchView(mode, e.target.value as AuthChannel)}
          >
            {Object.entries(channelNames)
              .filter(([k]) => k !== "passkey" || adapter.confirmDevice)
              .map(([k, n]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
          </select>
        </div>
        <form
          noValidate
          inert={maskedInline}
          onSubmit={(e) => {
            e.preventDefault();
            void begin(mode, e.currentTarget.querySelector("button[type=submit]"));
          }}
        >
          {v.look === "banner" && Object.keys(errors).length > 0 && (
            <div className={styles.error} data-look="banner" role="alert">
              <b>
                <Icon name={v.icon} /> 请检查以下内容
              </b>
              {Object.entries(errors).map(([k, e]) => (
                <div key={k}>{e.message}</div>
              ))}
            </div>
          )}
          {fields.map(field)}
          {actionButton(mode)}
        </form>
        {gate && policy?.placement === "inline" && (
          <>
            {policy.mask && <div aria-hidden className={styles.veil} />}
            <div className={styles.inlineGate}>{gate}</div>
          </>
        )}
        {notice && (
          <p role="status" className={styles.notice}>
            {notice}
          </p>
        )}
        {demoTools && (
          <div className={styles.demo} inert={maskedInline}>
            <small>{editable("demoNote")}</small>
            <button type="button" className={styles.link} onClick={fill}>
              填入演示资料
            </button>
          </div>
        )}
      </div>
      <Modal
        title="操作验证"
        open={!!gate && policy?.placement === "dialog"}
        onCancel={() => cancel()}
        footer={null}
        destroyOnHidden
        mask={{ enabled: policy?.mask ?? false, closable: false, blur: false }}
        styles={{ mask: { backgroundColor: "rgba(16,30,27," + (policy?.maskOpacity ?? 0) / 100 + ")" } }}
      >
        {policy?.placement === "dialog" && gate}
      </Modal>
      <Modal title="找回密码" open={resetOpen} onCancel={closeReset} footer={null}>
        {resetDone ? (
          <p role="status">{adapter.demo ? "演示请求已完成。" : ""}若邮箱已注册，将收到密码重置链接。</p>
        ) : (
          <form
            noValidate
            className={styles.recover}
            style={variables}
            onSubmit={(e) => {
              e.preventDefault();
              void requestReset();
            }}
          >
            <label htmlFor={id + "reset"}>注册邮箱</label>
            <input
              id={id + "reset"}
              type="email"
              autoComplete="email"
              value={resetEmail}
              onChange={(e) => {
                setResetEmail(e.target.value);
                setResetError("");
              }}
            />
            {resetError && <p role="alert">{resetError}</p>}
            <Button type="primary" htmlType="submit" loading={resetBusy}>
              发送重置链接{adapter.demo ? "（模拟）" : ""}
            </Button>
          </form>
        )}
      </Modal>
    </article>
  );
}
