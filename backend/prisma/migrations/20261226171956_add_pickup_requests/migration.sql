-- CreateTable
CREATE TABLE `PickupRequest` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `customerName` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `pickupAddress` VARCHAR(191) NULL,
    `deliveryAddress` VARCHAR(191) NULL,
    `pickupDate` DATETIME(3) NULL,
    `pickupTime` VARCHAR(191) NULL,
    `deliveryDate` DATETIME(3) NULL,
    `deliveryTime` VARCHAR(191) NULL,
    `requestType` ENUM('PICKUP_ONLY', 'DELIVERY_ONLY', 'PICKUP_AND_DELIVERY') NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'CONVERTED') NOT NULL DEFAULT 'PENDING',
    `notes` TEXT NULL,
    `orderId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `PickupRequest_orderId_key`(`orderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PickupRequestItem` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `requestId` INTEGER NOT NULL,
    `serviceId` INTEGER NOT NULL,
    `quantity` INTEGER NOT NULL,
    `unitPrice` DECIMAL(10, 2) NOT NULL,
    `subtotal` DECIMAL(10, 2) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `PickupRequest` ADD CONSTRAINT `PickupRequest_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PickupRequestItem` ADD CONSTRAINT `PickupRequestItem_requestId_fkey` FOREIGN KEY (`requestId`) REFERENCES `PickupRequest`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PickupRequestItem` ADD CONSTRAINT `PickupRequestItem_serviceId_fkey` FOREIGN KEY (`serviceId`) REFERENCES `Service`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
