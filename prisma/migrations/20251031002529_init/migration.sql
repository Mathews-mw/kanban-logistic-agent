-- CreateTable
CREATE TABLE "Setting" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "WeightReading" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "raw" TEXT NOT NULL,
    "gross" REAL,
    "tare" REAL,
    "net" REAL,
    "unit" TEXT NOT NULL,
    "status" TEXT,
    "indicatorId" TEXT,
    "readAt" DATETIME NOT NULL,
    "source" TEXT NOT NULL,
    "ticketHint" TEXT
);

-- CreateTable
CREATE TABLE "Outbox" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "payloadJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" DATETIME,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT
);

-- CreateIndex
CREATE INDEX "WeightReading_readAt_idx" ON "WeightReading"("readAt");

-- CreateIndex
CREATE INDEX "Outbox_sentAt_idx" ON "Outbox"("sentAt");
