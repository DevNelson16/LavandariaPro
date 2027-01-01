-- 1. Add the columns as nullable.
ALTER TABLE `orderitem`
ADD COLUMN `serviceName` VARCHAR(191) NULL;

ALTER TABLE `pickuprequestitem`
ADD COLUMN `serviceName` VARCHAR(191) NULL;

-- 2. Populate existing records with service names.
UPDATE `orderitem` oi
INNER JOIN `service` s ON s.id = oi.serviceId
SET oi.serviceName = s.name
WHERE oi.serviceName IS NULL;

UPDATE `pickuprequestitem` pri
INNER JOIN `service` s ON s.id = pri.serviceId
SET pri.serviceName = s.name
WHERE pri.serviceName IS NULL;

-- 3. Make the columns mandatory.
ALTER TABLE `orderitem`
MODIFY COLUMN `serviceName` VARCHAR(191) NOT NULL;

ALTER TABLE `pickuprequestitem`
MODIFY COLUMN `serviceName` VARCHAR(191) NOT NULL;