import { test } from "node:test";
import assert from "node:assert/strict";
import validate from "../src/middlewares/validate.middleware.js";
import * as learning from "../src/modules/learning/learning.schemas.js";
import * as content from "../src/modules/content/content.schemas.js";
import * as quiz from "../src/modules/quiz/quiz.schemas.js";
import * as live from "../src/modules/live/live.schemas.js";

const run = (schema, body) =>
  new Promise((resolve) => {
    const req = { body };
    validate(schema)(req, {}, (err) => resolve({ err, body: req.body }));
  });

test("unknown fields are stripped (no mass assignment)", async () => {
  const { err, body } = await run(learning.classUpdate, { title: "x", organizationId: "evil", teacherId: "t2" });
  assert.equal(err, undefined);
  assert.deepEqual(Object.keys(body).sort(), ["teacherId", "title"]);

  assert.deepEqual((await run(content.lectureUpdate, { title: "t", ownerId: "evil", classId: "c" })).body, { title: "t" });
  assert.deepEqual((await run(quiz.questionUpdate, { content: "q", quizId: "other" })).body, { content: "q" });
  assert.deepEqual((await run(quiz.answerUpdate, { content: "a", questionId: "other" })).body, { content: "a" });
});

test("invalid input returns 400 ApiError", async () => {
  const { err } = await run(quiz.quizUpdate, { passScore: 150 });
  assert.equal(err.statusCode, 400);
  assert.match(err.message, /passScore/);
  assert.equal((await run(live.sessionCreate, { classId: "c", title: "t", startAt: "not a date" })).err.statusCode, 400);
});

test("frontend class form still validates", async () => {
  const { err, body } = await run(learning.classCreate, {
    code: "C1", title: "Lớp", courseId: "c1", teacherId: "", status: "DRAFT", startDate: "2026-01-05", endDate: "",
  });
  assert.equal(err, undefined);
  assert.equal(body.teacherId, undefined);
  assert.ok(body.startDate instanceof Date);
  assert.equal(body.endDate, null);
});

test("media payload is whitelisted per content type", () => {
  assert.deepEqual(content.parsePayload("VIDEO", { videoUrl: "u", contentId: "evil", durationSecond: "30" }), { videoUrl: "u", durationSecond: 30 });
  assert.throws(() => content.parsePayload("DOCUMENT", { fileType: "pdf" }), (e) => e.statusCode === 400);
  assert.equal(content.parsePayload("QUIZ", undefined), undefined);
});

test("bulk question save requires a correct answer", () => {
  const bad = quiz.questionsReplace.safeParse({ questions: [{ content: "q", answers: [{ content: "a" }, { content: "b" }] }] });
  assert.equal(bad.success, false);
  const ok = quiz.questionsReplace.safeParse({ questions: [{ content: "q", answers: [{ content: "a", isCorrect: true }, { content: "b" }] }] });
  assert.equal(ok.success, true);
  assert.equal(ok.data.questions[0].score, 1);
});
