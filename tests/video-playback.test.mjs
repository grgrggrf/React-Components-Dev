import assert from "node:assert/strict";
import test from "node:test";
import { failureKind, watchPlayback } from "../src/uiComponents/VideoPlayer/playback.ts";
import { fillVideoText } from "../src/uiComponents/VideoPlayer/feedback.ts";

class Media extends EventTarget {
  time = 60;
  paused = false;
  seeking = false;
  ended = false;
  readyState = 4;
  get currentTime() { return this.time; }
  set currentTime(value) {
    this.time = value;
    this.seeking = true;
    this.readyState = 1;
    this.emit("seeking");
  }
  emit(name) { this.dispatchEvent(new Event(name)); }
  pause() { this.paused = true; this.emit("pause"); }
  async play() { this.paused = false; this.emit("play"); }
  decoded(readyState = 4) {
    this.seeking = false;
    this.readyState = readyState;
    this.emit("seeked");
  }
}

function fixture(t, initial) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const media = new Media();
  const history = [];
  const watch = watchPlayback(media, () => ({ delayMs: 250, timeoutMs: 10000, metadataTimeoutMs: 30000 }),
    value => history.push(value), initial);
  t.after(() => watch.dispose());
  return { media, history, watch, tick: ms => t.mock.timers.tick(ms) };
}

test("首载由外部请求计时，失败保留原本要恢复的跳转", t => {
  const point = { from: 60, time: 923, playing: true };
  const { watch, history, tick } = fixture(t, point);
  tick(249);
  assert.equal(history.length, 0);
  tick(1);
  assert.equal(history.at(-1).kind, "loading");
  tick(10000);
  assert.equal(history.length, 1);
  watch.fail("timeout");
  assert.equal(history.at(-1).timeoutMs, 30000);
  assert.deepEqual(watch.position(), point);
  watch.metadata();
  assert.equal(history.at(-1).kind, "timeout");
});

test("快速跳转不闪烁，暂停中取到一帧就结束等待", t => {
  const { watch, media, history, tick } = fixture(t);
  watch.metadata();
  watch.seek(923);
  tick(249);
  media.decoded();
  tick(10000);
  assert.deepEqual(history, []);
  media.pause();
  watch.seek(122);
  tick(250);
  assert.equal(history.at(-1).from, 923);
  media.decoded(2);
  tick(10000);
  assert.equal(history.at(-1), undefined);
  assert.equal(media.paused, true);
});

test("连续跳转只认最后的目标，重复缓冲不会延长超时，晚到的帧不能冲掉失败提示", t => {
  const { media, watch, history, tick } = fixture(t);
  watch.metadata();
  watch.seek(200);
  tick(120);
  watch.seek(923);
  tick(249);
  assert.equal(history.length, 0);
  tick(1);
  assert.equal(fillVideoText("{from} → {target}", history.at(-1)), "01:00 → 15:23");
  media.emit("waiting");
  media.emit("stalled");
  media.decoded(2);
  tick(9749);
  assert.equal(history.at(-1).kind, "loading");
  tick(1);
  assert.equal(history.at(-1).kind, "timeout");
  assert.deepEqual(watch.position(), { time: 923, from: 60, playing: true });
  assert.ok(media.paused);
  media.decoded();
  media.emit("canplay");
  assert.equal(history.at(-1).kind, "timeout");
  assert.equal(watch.canSeek, true);
  watch.seek(60);
  media.decoded();
  assert.equal(history.at(-1), undefined);
  assert.equal(media.paused, false);
});

test("自然卡顿无需返回按钮，暂停、恢复和切集都清除旧计时", t => {
  const { media, watch, history, tick } = fixture(t);
  watch.metadata();
  media.readyState = 2;
  media.emit("waiting");
  tick(250);
  assert.equal(history.at(-1).from, undefined);
  media.pause();
  tick(10000);
  assert.equal(history.at(-1), undefined);
  void media.play();
  tick(250);
  assert.equal(history.at(-1).kind, "loading");
  media.readyState = 4;
  media.emit("playing");
  assert.equal(history.at(-1), undefined);
  watch.seek(923);
  watch.dispose();
  media.emit("waiting");
  tick(20000);
  assert.equal(history.at(-1), undefined);
});

test("超时后又发生致命错误时保留原提示，返回进度需要重新加载", t => {
  const { watch, history, tick } = fixture(t);
  watch.metadata();
  watch.seek(923);
  tick(10000);
  assert.equal(watch.canSeek, true);
  watch.fail("server");
  assert.equal(watch.canSeek, false);
  assert.equal(history.at(-1).kind, "timeout");
  assert.equal(watch.position().from, 60);
});

test("加载期间收到手动播放意图，失败时仍记住该意图", t => {
  const { watch, media } = fixture(t, { time: 0, playing: false });
  media.emit("play");
  watch.fail("network");
  assert.equal(watch.position().playing, true);
});

test("切换片源后旧的播放拒绝不能改写提示", async t => {
  const { watch, media, history } = fixture(t);
  watch.metadata();
  media.play = () => Promise.reject(new Error("上一集已被替换"));
  watch.requestPlay();
  watch.dispose();
  await Promise.resolve();
  assert.deepEqual(history, []);
});

test("网络和解码错误不推断为视频下架、缺失或损坏", () => {
  assert.equal(failureKind(503), "server");
  assert.equal(failureKind(504), "timeout");
  assert.equal(failureKind("offline"), "offline");
  assert.equal(failureKind("lost"), "network");
  assert.equal(failureKind(404), "unknown");
  assert.equal(failureKind(), "unknown");
  assert.equal(fillVideoText("等待 {seconds} 秒，返回 {from}", { kind: "timeout", timeoutMs: 1500, from: 3661 }),
    "等待 1.5 秒，返回 01:01:01");
});
