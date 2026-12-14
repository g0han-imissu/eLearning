-- AlterTable
ALTER TABLE "quiz_attempts" ADD COLUMN     "focusLostCount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "quizzes" ADD COLUMN     "maxAttempts" INTEGER,
ADD COLUMN     "shuffleQuestions" BOOLEAN NOT NULL DEFAULT false;

