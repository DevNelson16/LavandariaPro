/*
  Warnings:

  - A unique constraint covering the columns `[activationTokenHash]` on the table `Customer` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX `Customer_activationTokenHash_key` ON `Customer`(`activationTokenHash`);

-- CreateIndex
CREATE INDEX `Customer_active_createdAt_idx` ON `Customer`(`active`, `createdAt`);

-- CreateIndex
CREATE INDEX `Order_customerId_createdAt_idx` ON `Order`(`customerId`, `createdAt`);

-- CreateIndex
CREATE INDEX `Service_active_createdAt_idx` ON `Service`(`active`, `createdAt`);
