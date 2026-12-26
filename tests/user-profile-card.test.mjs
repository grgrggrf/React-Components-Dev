import test from "node:test";
import assert from "node:assert/strict";
import { createProfileMock } from "../src/uiComponents/UserProfileCard/mock.ts";
import {
  ageFromBirth, projectFields, validDetails, validateProfile, validateReceipt,
} from "../src/uiComponents/UserProfileCard/profile.ts";

const signal = new AbortController().signal;

test("生日按日历计算周岁，拒绝无效日期、未来日期和生日年龄冲突", async () => {
  assert.equal(ageFromBirth("2000-05-16", "2026-05-15"), 25);
  assert.equal(ageFromBirth("2000-05-16", "2026-05-16"), 26);
  assert.equal(ageFromBirth("2024-02-29", "2025-02-28"), 0);
  assert.equal(ageFromBirth("2024-02-29", "2025-03-01"), 1);
  assert.equal(ageFromBirth("2025-02-29", "2026-03-01"), null);
  assert.equal(ageFromBirth("2030-01-01", "2026-03-01"), null);
  const { details } = await createProfileMock().load("me", signal);
  assert.equal(validDetails({ ...details, age: 20 }), false);
  assert.equal(validDetails({ ...details, birth: "", age: 0 }), true);
  assert.equal(validDetails({ ...details, birth: "", age: 20.5 }), false);
  assert.equal(validDetails({ ...details, name: "   " }), false);
  assert.equal(validDetails({ ...details, privacy: {} }), false);
});

test("本人保存隐私设置，访客、粉丝、互关仅看到各自获准的字段", async () => {
  const source = createProfileMock();
  const { details } = await source.load("me", signal);
  details.privacy.birth = "all";
  details.privacy.school = "mutual";
  details.gender = "保密";
  details.name = "夏天";
  const result = await source.commit({ userId: "me", requestId: "save", action: { type: "save", details } }, signal);
  assert.equal(validateReceipt(result, "me", "save").name, "夏天");
  details.school = "未提交的修改";
  const saved = await source.load("me", signal);
  const everyone = projectFields(saved.details, true, "all");
  assert.deepEqual(everyone, { bio: details.bio, birthday: "05-16" });
  const fan = projectFields(saved.details, true, "fans");
  assert.deepEqual(fan, { ...everyone, city: details.city });
  const mutual = projectFields(saved.details, true, "mutual");
  assert.deepEqual(mutual, { ...fan, school: "江南艺术学院", online: true });
  assert.equal(projectFields(saved.details, true, "me").birthday, details.birth);
  assert.throws(() => validateReceipt(result, "me", "wrong"), { code: "invalid" });
});

test("取消互关立即隐藏学校，原请求重试和核对不会重复扣除粉丝", async () => {
  const source = createProfileMock();
  const before = await source.load("man", signal);
  assert.ok(before.fields.school);
  const command = { userId: "man", requestId: "f", action: { type: "follow", enabled: false } };
  assert.equal(await source.check("man", "f", signal), "missing");
  const first = await source.commit(command, signal);
  assert.equal("school" in first.profile.fields, false);
  assert.equal("online" in first.profile.fields, false);
  assert.equal(first.profile.stats.fans, before.stats.fans - 1);
  assert.deepEqual(await source.commit(command, signal), first);
  assert.deepEqual(await source.check("man", "f", signal), first);
  await assert.rejects(source.check("lin", "f", signal), { code: 409 });
});

test("拉黑解除双向关系，禁止私信和关注，解封不自动恢复关注", async () => {
  const source = createProfileMock();
  const send = (requestId, action) => source.commit({ userId: "man", action, requestId }, signal);
  const { profile } = await send("block", { type: "block", enabled: true });
  assert.equal(profile.access, "blocked");
  assert.deepEqual(profile.fields, {});
  assert.equal(profile.stats, undefined);
  await assert.rejects(send("f", { type: "follow", enabled: true }), { code: 403 });
  await assert.rejects(send("m", { type: "message", text: "你好" }), { code: 403 });
  const { profile: unblocked } = await send("unblock", { type: "block", enabled: false });
  assert.equal(unblocked.following, false);
  assert.equal(unblocked.followsMe, false);
  const report = { type: "report", reason: "其他", description: "重复发送私信" };
  await assert.rejects(send("noReason", { ...report, description: " " }), { code: 400 });
  assert.equal((await send("report", report)).profile.reported, true);
  await assert.rejects(send("again", report), { code: 409 });
});

test("区分空结果、访客、受限和越权，拒绝含完整生日或本人数据的访客回包", async () => {
  const guest = createProfileMock({ viewerId: null });
  const source = createProfileMock();
  assert.equal(await createProfileMock({ empty: true }).load("me", signal), null);
  assert.equal(await source.load("missing", signal), null);
  assert.equal((await source.load("cat", signal)).access, "restricted");
  const profile = await guest.load("me", signal);
  assert.equal(validateProfile(profile, "me").kind, "public");
  assert.equal("details" in profile, false);
  assert.equal(profile.canMessage, false);
  for (const bad of [{ details: {} }, { school: "私人学校" }, { fields: { birthday: "2001-05-16" } }, { id: "other" }]) {
    assert.throws(() => validateProfile({ ...profile, ...bad }, "me"), { code: "invalid" });
  }
  const command = { userId: "lin", requestId: "write", action: { type: "save", details: {} } };
  await assert.rejects(guest.commit(command, signal), { code: 401 });
  await assert.rejects(source.commit(command, signal), { code: 403 });
  await assert.rejects(source.load("me", AbortSignal.abort()), { name: "AbortError" });
});
