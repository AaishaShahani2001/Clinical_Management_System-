-- AlterTable
ALTER TABLE `audit_logs` ADD COLUMN `userAgent` VARCHAR(255) NULL;

-- CreateTable
CREATE TABLE `audit_history` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NULL,
    `actorName` VARCHAR(120) NOT NULL,
    `roleName` VARCHAR(80) NOT NULL,
    `action` VARCHAR(60) NOT NULL,
    `module` VARCHAR(60) NOT NULL,
    `entityType` VARCHAR(60) NOT NULL,
    `entityId` VARCHAR(40) NULL,
    `description` TEXT NULL,
    `oldValues` JSON NULL,
    `newValues` JSON NULL,
    `ip` VARCHAR(45) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `audit_history_userId_idx`(`userId`),
    INDEX `audit_history_module_createdAt_idx`(`module`, `createdAt`),
    INDEX `audit_history_action_createdAt_idx`(`action`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `audit_logs_status_createdAt_idx` ON `audit_logs`(`status`, `createdAt`);

-- AddForeignKey
ALTER TABLE `audit_history` ADD CONSTRAINT `audit_history_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
