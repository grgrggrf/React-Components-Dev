import { useState } from "react";
import { AuthForm } from "./AuthForm";
import { createAuthConfig, type AuthPreset } from "./config";
import { createDemoAuthAdapter } from "./adapter";

/** 独立演示入口，生产环境通过 AuthForm 的 adapter 参数提供真实鉴权。 */
export function DemoAuthForm({ preset, brand, loginTitle, registerTitle, onDone }: {
  preset: AuthPreset; brand: string; loginTitle: string; registerTitle: string; onDone: () => void;
}) {
  const [adapter] = useState(createDemoAuthAdapter);
  const config = createAuthConfig(preset);
  Object.assign(config.text, { brand, loginTitle, registerTitle });
  return <AuthForm key={preset} config={config} adapter={adapter} onSuccess={onDone} demoTools />;
}
