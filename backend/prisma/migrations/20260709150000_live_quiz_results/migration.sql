-- CreateTable
CREATE TABLE "live_quiz_results" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT,
    "classId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "quizSnapshot" JSONB NOT NULL,
    "answers" JSONB NOT NULL,
    "correct" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "scorePercent" DECIMAL(5,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "live_quiz_results_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "live_quiz_results_classId_studentId_createdAt_idx" ON "live_quiz_results"("classId", "studentId", "createdAt");

-- AddForeignKey
ALTER TABLE "live_quiz_results" ADD CONSTRAINT "live_quiz_results_classId_fkey" FOREIGN KEY ("classId") REFERENCES "classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "live_quiz_results" ADD CONSTRAINT "live_quiz_results_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
