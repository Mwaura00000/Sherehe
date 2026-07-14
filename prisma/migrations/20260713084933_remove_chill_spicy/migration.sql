-- Drop Table and Types if they exist from previous db pushes
DROP TABLE IF EXISTS "Prompt";
DROP TYPE IF EXISTS "PromptType";
DROP TYPE IF EXISTS "DifficultyLevel";

-- CreateEnum
CREATE TYPE "PromptType" AS ENUM ('TRUTH', 'DARE', 'WILDCARD');

-- CreateEnum
CREATE TYPE "DifficultyLevel" AS ENUM ('WILD', 'SAVAGE');

-- CreateTable
CREATE TABLE "Prompt" (
    "id" TEXT NOT NULL,
    "type" "PromptType" NOT NULL,
    "level" "DifficultyLevel",
    "text" TEXT NOT NULL,
    "gameType" TEXT NOT NULL DEFAULT 'TRUTH_OR_DARE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Prompt_pkey" PRIMARY KEY ("id")
);
