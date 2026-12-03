-- CreateTable
CREATE TABLE `OrderActivity` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `orderId` INTEGER NOT NULL,
    `employeeId` INTEGER NOT NULL,
    `action` ENUM('ORDER_CREATED', 'STATUS_CHANGED', 'NOTES_UPDATED', 'EMPLOYEE_ASSIGNED', 'DELIVERY_DATE_UPDATED') NOT NULL,
    `description` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `OrderActivity_orderId_createdAt_idx`(`orderId`, `createdAt`),
    INDEX `OrderActivity_employeeId_createdAt_idx`(`employeeId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `OrderActivity` ADD CONSTRAINT `OrderActivity_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderActivity` ADD CONSTRAINT `OrderActivity_employeeId_fkey` FOREIGN KEY (`employeeId`) REFERENCES `Employee`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
