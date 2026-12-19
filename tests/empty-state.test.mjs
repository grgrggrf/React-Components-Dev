import test from "node:test";
import assert from "node:assert/strict";
import { createCommentMockSource } from "../src/uiComponents/CommentSection/mockSource.ts";
import { createRatingMock, validateRating } from "../src/uiComponents/Rating/source.ts";

const viewer = { id: "reader", name: "读者" };
const discussion = {
  contentId: "article-1",
  authorId: "author",
  viewer,
  editMinutes: 15,
  slowSeconds: 0,
  sharedInterval: true,
  readOnly: false,
};
const all = { sort: "latest", search: "", authorOnly: false };
const firstComment = {
  type: "publish",
  submissionId: "comment-1",
  body: { text: "第一条留言", images: [], spoiler: false },
};

test("空评论区首次请求失败后重试返回空列表，第一条评论只写入一次", async () => {
  const source = createCommentMockSource({ seed: false, failFirstList: true, review: "approved" });
  const read = (filter = all) => source.list(discussion, filter, 0, 3, 2);
  await assert.rejects(read(), /加载失败/);
  assert.deepEqual(await read(), { items: [], total: 0, next: null });
  await source.act(discussion, firstComment);
  await source.act(discussion, firstComment);
  assert.equal((await read({ ...all, authorOnly: true })).total, 0);
  assert.equal((await read({ ...all, search: "不匹配" })).total, 0);
  const page = await read();
  assert.equal(page.total, 1);
  assert.equal(page.items[0].root.text, firstComment.body.text);
  assert.equal(page.next, null);
});

test("显式空列表不回填示例，其他作品及访客均看不到待审核的首条评论", async () => {
  const source = createCommentMockSource({ initialComments: [], review: "pending" });
  const read = (context) => source.list(context, all, 0, 3, 2);
  assert.equal((await read(discussion)).total, 0);
  await source.act(discussion, firstComment);
  assert.equal((await read(discussion)).items[0].root.review, "pending");
  assert.equal((await read({ ...discussion, viewer: null })).total, 0);
  assert.equal((await read({ ...discussion, contentId: "article-2" })).total, 0);
});

test("无人评分时，首票按量表换算为十分制，重复发布和改分都保持一人", async () => {
  const source = createRatingMock(5, true);
  const { signal } = new AbortController();
  assert.deepEqual(await source.load(signal), { average: 0, ratingCount: 0, mine: 0 });
  const first = { requestId: "first", score: 4.5 };
  const result = await source.publish(first, signal);
  assert.equal(result.average, 9);
  assert.equal(result.ratingCount, 1);
  assert.deepEqual(await source.publish(first, signal), result);
  const changed = await source.publish({ requestId: "second", score: 2 }, signal);
  assert.equal(changed.average, 4);
  assert.equal(changed.ratingCount, 1);
  assert.equal((await createRatingMock().load(signal)).ratingCount, 5619);
});

test("无人评分时半分向下归档，改分只移动一票，平均分保留实际分值", async () => {
  const source = createRatingMock(5, true, [1, 2, 3, 4, 5]);
  const { signal } = new AbortController();
  assert.deepEqual((await source.load(signal)).starCounts, [0, 0, 0, 0, 0]);
  for (const [score, band] of [[0.5, 1], [1.5, 1], [2.5, 2], [3.5, 3], [4.5, 4], [5, 5]]) {
    const command = { score, requestId: String(score) };
    const snapshot = validateRating(await source.publish(command, signal), 5);
    assert.equal(snapshot.ratingCount, 1);
    assert.equal(snapshot.mine, score);
    assert.equal(snapshot.average, score * 2);
    assert.deepEqual(snapshot.starCounts, [1, 2, 3, 4, 5].map(n => n === band ? 1 : 0));
    assert.deepEqual(await source.publish(command, signal), snapshot);
  }
  await assert.rejects(source.publish({ score: 0, requestId: "clear" }, signal), { code: 400 });
  assert.deepEqual((await source.load(signal)).starCounts, [0, 0, 0, 0, 1]);
});

test("部分分档无人评分时保留其他人的票，核对接口返回的分档和人数", async () => {
  const source = createRatingMock(5, false, [0, 2, 1, 0, 0]);
  const { signal } = new AbortController();
  const first = await source.publish({ score: 4.5, requestId: "a" }, signal);
  assert.deepEqual(first.starCounts, [0, 2, 1, 1, 0]);
  assert.equal(first.average, 5.75);
  const next = await source.publish({ score: 1.5, requestId: "b" }, signal);
  assert.deepEqual(next.starCounts, [1, 2, 1, 0, 0]);
  assert.equal(next.ratingCount, 4);
  assert.equal(next.average, 4.25);
  for (const starCounts of [[1, 2], [1, 2, 1, 1, 0], [0, 2, 1, 1, 0], [1, 2, 2, -1, 0]]) {
    assert.throws(() => validateRating({ ...next, starCounts }, 5), { code: "invalid" });
  }
  const legacy = await createRatingMock(10).load(signal);
  assert.equal(validateRating(legacy, 10).starCounts, undefined);
});
