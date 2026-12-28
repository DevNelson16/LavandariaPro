-- AlterTable
ALTER TABLE `customer` ADD COLUMN `activationTokenExpiresAt` DATETIME(3) NULL,
    ADD COLUMN `activationTokenHash` VARCHAR(191) NULL,
    ADD COLUMN `hasAccount` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `password` VARCHAR(191) NULL;
