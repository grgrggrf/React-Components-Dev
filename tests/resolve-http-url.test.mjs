import test from "node:test";
import assert from "node:assert/strict";
import { resolveHttpUrl } from "../src/utils/resolveHttpUrl/resolveHttpUrl.ts";

test("同源模式下可以解析相对头像路径，拒绝跨域地址", () => {
  const options = { baseUrl: "https://example.com/users/", sameOrigin: true };
  assert.equal(resolveHttpUrl("../avatars/me.png", options), "https://example.com/avatars/me.png");
  assert.equal(resolveHttpUrl("https://other.example/avatar.png", options), undefined);
});
