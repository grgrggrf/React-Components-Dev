import { useLayoutEffect, useMemo, useRef } from "react";
import type { CSSProperties } from "react";
import { ConfigProvider, theme } from "antd";
import type { ThemeConfig } from "antd";
import type { ThemeProviderProps } from "./Theme.types";
import { normalizeThemeSettings, resolveThemePalette } from "./themeSettings";
import { useThemeClock } from "./useThemeClock";
import { ThemeContext } from "./themeContext";
import styles from "./ThemeProvider.module.css";

export function ThemeProvider({ settings, onSettingsChange, getServerTime, global = false, children }: ThemeProviderProps) {
  const config = useMemo(() => normalizeThemeSettings(settings), [settings]);
  const clock = useThemeClock(config, getServerTime);
  const palette = useMemo(() => resolveThemePalette(config, clock.mode), [config, clock.mode]);
  const variables = useMemo(() => {
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(palette)) {
      const name = key === "shadow" ? "shadow-color" : key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
      result[`--app-${name}`] = value;
    }
    result["--app-radius"] = `${config.radius}px`;
    result["--app-font-size"] = `${config.fontSize}px`;
    result["--app-shadow"] = `0 6px 24px ${palette.shadow}${Math.round(config.shadowOpacity / 100 * 255).toString(16).padStart(2, "0")}`;
    result["--app-transition"] = config.toggle.animated ? `${config.toggle.duration}ms` : "0ms";
    return result;
  }, [palette, config]);

  // 保存接管前的根节点样式，退出全局主题时一次恢复。
  const originalVariables = useRef(new Map<string, string>());
  useLayoutEffect(() => {
    if (!global) return;
    const root = document.documentElement;
    const previousMode = root.getAttribute("data-app-theme");
    const previousScheme = root.style.colorScheme;
    const previous = originalVariables.current;
    return () => {
      previous.forEach((value, key) => { if (value) root.style.setProperty(key, value); else root.style.removeProperty(key); });
      previous.clear();
      if (previousMode === null) root.removeAttribute("data-app-theme"); else root.setAttribute("data-app-theme", previousMode);
      root.style.colorScheme = previousScheme;
    };
  }, [global]);

  useLayoutEffect(() => {
    if (!global) return;
    const root = document.documentElement;
    if (root.dataset.appTheme !== clock.mode) root.dataset.appTheme = clock.mode;
    if (root.style.colorScheme !== clock.mode) root.style.colorScheme = clock.mode;
    for (const [key, value] of Object.entries(variables)) {
      const current = root.style.getPropertyValue(key);
      if (current === value) continue;
      if (!originalVariables.current.has(key)) originalVariables.current.set(key, current);
      root.style.setProperty(key, value);
    }
  }, [global, variables, clock.mode]);

  const antdTheme: ThemeConfig = {
    algorithm: clock.mode === "dark" ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: palette.primary, colorLink: palette.link, colorLinkHover: palette.primary,
      colorBgLayout: palette.page, colorBgContainer: palette.surface, colorBgElevated: palette.elevated,
      colorText: palette.text, colorTextHeading: palette.heading, colorTextSecondary: palette.secondary,
      colorTextTertiary: palette.secondary, colorTextQuaternary: palette.disabledText, colorTextDisabled: palette.disabledText,
      colorBorder: palette.border, colorBorderSecondary: palette.divider, colorSplit: palette.divider,
      controlItemBgActive: palette.selected, colorFillAlter: palette.page, colorBgContainerDisabled: palette.buttonDisabled,
      borderRadius: config.radius, fontSize: config.fontSize, boxShadow: variables["--app-shadow"], boxShadowSecondary: variables["--app-shadow"],
      motion: config.toggle.animated,
    },
    components: {
      Button: {
        colorPrimary: palette.button, colorPrimaryHover: palette.buttonHover, colorPrimaryActive: palette.buttonActive,
        primaryColor: palette.buttonText, defaultBg: palette.surface, defaultColor: palette.text,
        defaultHoverBg: palette.selected, defaultHoverColor: palette.primary, defaultHoverBorderColor: palette.primary,
        defaultActiveBg: palette.selected, defaultActiveColor: palette.primary, defaultActiveBorderColor: palette.primary,
        defaultBgDisabled: palette.buttonDisabled, colorTextDisabled: palette.disabledText,
      },
      Input: { colorBgContainer: palette.input, activeBg: palette.input, hoverBg: palette.input },
      InputNumber: { colorBgContainer: palette.input, activeBg: palette.input, hoverBg: palette.input },
      Select: { selectorBg: palette.input, optionSelectedBg: palette.selected },
      Layout: { headerBg: palette.surface, headerColor: palette.text, siderBg: palette.surface, bodyBg: palette.page, footerBg: palette.surface },
      Menu: { itemBg: palette.surface, itemColor: palette.text, itemSelectedBg: palette.selected, itemSelectedColor: palette.primary },
    },
  };

  return <ThemeContext.Provider value={{ ...clock, settings: config, palette, setMode: mode => onSettingsChange({ ...config, policy: "manual", manualMode: mode }) }}>
    <ConfigProvider theme={antdTheme}>
      <div className={styles.scope} style={{ ...variables, colorScheme: clock.mode } as CSSProperties} data-theme-scope={clock.mode}>{children}</div>
    </ConfigProvider>
  </ThemeContext.Provider>;
}
