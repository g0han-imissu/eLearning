// Kiểm tra phân quyền ở tầng service với repository giả lập (không cần DB).
import { test, mock } from "node:test";
import assert from "node:assert/strict";

const classes = { c1: { id: "c1", teacherId: "t1", courseId: "course1" } };
const updates = [];
mock.module("../src/modules/learning/learning.repository.js", {
  exports: {
    findClassById: async (id) => classes[id] ?? null,
    findCourseById: async (id) => (id.startsWith("course") ? { id } : null),
    findUserById: async (id) => ({ id }),
    findProgramById: async (id) => (id === "p-ok" ? { id } : null),
    findTeachersByCourse: async () => [],
    updateClass: async (id, data) => { updates.push({ id, data }); return { id, ...data }; },
    updateCourse: async (id, data) => ({ id, ...data }),
  },
});

const quizzes = { qz1: { id: "qz1", content: { module: { lecture: { ownerId: "t1" } } }, questions: [] } };
mock.module("../src/modules/quiz/quiz.repository.js", {
  exports: { findQuizById: async (id) => quizzes[id] ?? null },
});
mock.module("../src/lib/prisma.js", { exports: { default: {}, prismaAdmin: {} } });

const learning = await import("../src/modules/learning/learning.service.js");
const quizSvc = await import("../src/modules/quiz/quiz.service.js");

const teacher = (id) => ({ id, roles: ["TEACHER"] });
const admin = { id: "adm", roles: ["ORG_ADMIN"] };

test("teacher cannot edit another teacher's class", async () => {
  await assert.rejects(learning.updateClass("c1", { title: "x" }, teacher("t2")), (e) => e.statusCode === 403);
});

test("teacher cannot reassign own class to another teacher or course", async () => {
  await assert.rejects(learning.updateClass("c1", { teacherId: "t2" }, teacher("t1")), (e) => e.statusCode === 403);
  await assert.rejects(learning.updateClass("c1", { courseId: "course2" }, teacher("t1")), (e) => e.statusCode === 403);
});

test("teacher can edit own class title", async () => {
  updates.length = 0;
  await learning.updateClass("c1", { title: "Mới" }, teacher("t1"));
  assert.deepEqual(updates[0], { id: "c1", data: { title: "Mới" } });
});

test("admin can move class to another course", async () => {
  await learning.updateClass("c1", { courseId: "course2" }, admin);
  await assert.rejects(learning.updateClass("c1", { courseId: "nope" }, admin), (e) => e.statusCode === 404);
});

test("course cannot point to a program outside the org", async () => {
  await assert.rejects(learning.updateCourse("course1", { programId: "p-other" }), (e) => e.statusCode === 404);
});

test("full quiz (with answers) only for owner or org admin", async () => {
  await assert.rejects(quizSvc.getQuiz("qz1", { id: "s1", roles: ["STUDENT"] }), (e) => e.statusCode === 403);
  await assert.rejects(quizSvc.getQuiz("qz1", teacher("t2")), (e) => e.statusCode === 403);
  assert.equal((await quizSvc.getQuiz("qz1", teacher("t1"))).id, "qz1");
  assert.equal((await quizSvc.getQuiz("qz1", admin)).id, "qz1");
});
