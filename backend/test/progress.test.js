import test from "node:test";
import assert from "node:assert/strict";
import { progressState, isMediaChanged } from "../src/modules/content/progress.logic.js";

const now = new Date("2026-12-26T00:00:00Z");

test("progress is derived from completed contents", () => {
  const s = progressState({ total: 3, done: 1, enrollment: { status: "ENROLLED", completedAt: null }, now });
  assert.deepEqual(s, { progress: 33.33, status: "IN_PROGRESS", completedAt: null });
});

test("completedAt is set once and cleared when progress drops", () => {
  const first = new Date("2026-12-01T00:00:00Z");
  assert.equal(progressState({ total: 2, done: 2, enrollment: { status: "IN_PROGRESS", completedAt: null }, now }).completedAt, now);
  assert.equal(progressState({ total: 2, done: 2, enrollment: { status: "COMPLETED", completedAt: first }, now }).completedAt, first);
  const dropped = progressState({ total: 2, done: 0, enrollment: { status: "COMPLETED", completedAt: first }, now });
  assert.deepEqual(dropped, { progress: 0, status: "IN_PROGRESS", completedAt: null });
});

test("class without contents stays at 0", () => {
  assert.equal(progressState({ total: 0, done: 0, enrollment: { status: "ENROLLED", completedAt: null }, now }).progress, 0);
});

test("only a new file resets students' progress", () => {
  const current = { video: { videoUrl: "a.mp4" }, document: { fileUrl: "a.pdf" } };
  assert.equal(isMediaChanged("VIDEO", current, { videoUrl: "a.mp4", durationSecond: 5 }), false);
  assert.equal(isMediaChanged("VIDEO", current, { videoUrl: "b.mp4" }), true);
  assert.equal(isMediaChanged("DOCUMENT", current, { fileUrl: "a.pdf" }), false);
  assert.equal(isMediaChanged("QUIZ", current, { title: "Tên mới" }), false);
});
