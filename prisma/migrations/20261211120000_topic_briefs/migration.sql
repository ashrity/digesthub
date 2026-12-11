-- Replaces the newsletter-forwarding schema with topic-based daily briefs.
-- The old tables and their rows are dropped.

-- DropForeignKey
ALTER TABLE "InboundEmail" DROP CONSTRAINT "InboundEmail_newsletterId_fkey";

-- DropForeignKey
ALTER TABLE "InboundEmail" DROP CONSTRAINT "InboundEmail_userId_fkey";

-- DropForeignKey
ALTER TABLE "Subscription" DROP CONSTRAINT "Subscription_newsletterId_fkey";

-- DropForeignKey
ALTER TABLE "Subscription" DROP CONSTRAINT "Subscription_userId_fkey";

-- DropTable
DROP TABLE "DigestLog";

-- DropTable
DROP TABLE "InboundEmail";

-- DropTable
DROP TABLE "Newsletter";

-- DropTable
DROP TABLE "Subscription";

-- DropTable
DROP TABLE "User";

-- DropEnum
DROP TYPE "Category";

-- CreateTable
CREATE TABLE "Subscriber" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "topics" TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "lastManualSendAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subscriber_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TopicBrief" (
    "id" TEXT NOT NULL,
    "topicKey" TEXT NOT NULL,
    "dateKey" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TopicBrief_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DigestLog" (
    "id" TEXT NOT NULL,
    "subscriberId" TEXT NOT NULL,
    "dateKey" TEXT NOT NULL,
    "storyCount" INTEGER NOT NULL DEFAULT 0,
    "scheduledFor" TIMESTAMP(3) NOT NULL,
    "providerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DigestLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Subscriber_email_key" ON "Subscriber"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Subscriber_token_key" ON "Subscriber"("token");

-- CreateIndex
CREATE UNIQUE INDEX "TopicBrief_topicKey_dateKey_key" ON "TopicBrief"("topicKey", "dateKey");

-- CreateIndex
CREATE UNIQUE INDEX "DigestLog_subscriberId_dateKey_key" ON "DigestLog"("subscriberId", "dateKey");

-- AddForeignKey
ALTER TABLE "DigestLog" ADD CONSTRAINT "DigestLog_subscriberId_fkey" FOREIGN KEY ("subscriberId") REFERENCES "Subscriber"("id") ON DELETE CASCADE ON UPDATE CASCADE;

