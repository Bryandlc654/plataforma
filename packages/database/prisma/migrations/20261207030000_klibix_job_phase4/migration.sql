-- Klibix Job, fase 4: pagos en garantía, saldo, retiros, entregas, reseñas y disputas.

-- AlterTable
ALTER TABLE `job_milestones`
    ADD COLUMN `escrow_status` VARCHAR(191) NOT NULL DEFAULT 'unfunded',
    ADD COLUMN `funded_at` DATETIME(3) NULL,
    ADD COLUMN `released_at` DATETIME(3) NULL,
    ADD COLUMN `platform_fee` DECIMAL(10, 2) NULL,
    ADD COLUMN `net_amount` DECIMAL(10, 2) NULL;

-- CreateTable
CREATE TABLE `job_escrow_payments` (
    `id` VARCHAR(191) NOT NULL,
    `milestone_id` VARCHAR(191) NOT NULL,
    `contract_id` VARCHAR(191) NOT NULL,
    `client_id` VARCHAR(191) NOT NULL,
    `provider` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'pending',
    `amount` DECIMAL(10, 2) NOT NULL,
    `fee_amount` DECIMAL(10, 2) NULL,
    `net_amount` DECIMAL(10, 2) NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `client_transaction_id` VARCHAR(191) NOT NULL,
    `provider_order_id` VARCHAR(191) NULL,
    `provider_capture_id` VARCHAR(191) NULL,
    `provider_transaction_id` VARCHAR(191) NULL,
    `metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `paid_at` DATETIME(3) NULL,
    `released_at` DATETIME(3) NULL,
    `refunded_at` DATETIME(3) NULL,

    UNIQUE INDEX `job_escrow_payments_client_transaction_id_key`(`client_transaction_id`),
    INDEX `job_escrow_payments_milestone_id_status_idx`(`milestone_id`, `status`),
    INDEX `job_escrow_payments_contract_id_status_idx`(`contract_id`, `status`),
    INDEX `job_escrow_payments_client_id_idx`(`client_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_wallets` (
    `id` VARCHAR(191) NOT NULL,
    `profile_id` VARCHAR(191) NOT NULL,
    `available_balance` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `job_wallets_profile_id_key`(`profile_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_ledger_entries` (
    `id` VARCHAR(191) NOT NULL,
    `profile_id` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `description` VARCHAR(191) NOT NULL,
    `contract_id` VARCHAR(191) NULL,
    `milestone_id` VARCHAR(191) NULL,
    `payment_id` VARCHAR(191) NULL,
    `withdrawal_id` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `job_ledger_entries_profile_id_created_at_idx`(`profile_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_withdrawals` (
    `id` VARCHAR(191) NOT NULL,
    `profile_id` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `method` VARCHAR(191) NOT NULL,
    `account_encrypted` TEXT NOT NULL,
    `account_hint` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'pending',
    `note` TEXT NULL,
    `requested_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `resolved_at` DATETIME(3) NULL,
    `resolved_by_id` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `job_withdrawals_profile_id_created_at_idx`(`profile_id`, `created_at`),
    INDEX `job_withdrawals_status_requested_at_idx`(`status`, `requested_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_deliveries` (
    `id` VARCHAR(191) NOT NULL,
    `milestone_id` VARCHAR(191) NOT NULL,
    `contract_id` VARCHAR(191) NOT NULL,
    `freelancer_id` VARCHAR(191) NOT NULL,
    `message` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'submitted',
    `submitted_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `reviewed_at` DATETIME(3) NULL,
    `auto_approve_at` DATETIME(3) NULL,
    `client_note` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `job_deliveries_milestone_id_created_at_idx`(`milestone_id`, `created_at`),
    INDEX `job_deliveries_contract_id_status_idx`(`contract_id`, `status`),
    INDEX `job_deliveries_status_auto_approve_at_idx`(`status`, `auto_approve_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_delivery_attachments` (
    `id` VARCHAR(191) NOT NULL,
    `delivery_id` VARCHAR(191) NOT NULL,
    `file_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `job_delivery_attachments_file_id_key`(`file_id`),
    INDEX `job_delivery_attachments_delivery_id_idx`(`delivery_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_reviews` (
    `id` VARCHAR(191) NOT NULL,
    `contract_id` VARCHAR(191) NOT NULL,
    `from_id` VARCHAR(191) NOT NULL,
    `to_id` VARCHAR(191) NOT NULL,
    `rating` INTEGER NOT NULL,
    `comment` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `job_reviews_contract_id_from_id_key`(`contract_id`, `from_id`),
    INDEX `job_reviews_to_id_created_at_idx`(`to_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_disputes` (
    `id` VARCHAR(191) NOT NULL,
    `contract_id` VARCHAR(191) NOT NULL,
    `milestone_id` VARCHAR(191) NULL,
    `opened_by_id` VARCHAR(191) NOT NULL,
    `reason` VARCHAR(191) NOT NULL,
    `details` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'open',
    `resolution` TEXT NULL,
    `resolved_by_id` VARCHAR(191) NULL,
    `resolved_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `job_disputes_contract_id_status_idx`(`contract_id`, `status`),
    INDEX `job_disputes_status_created_at_idx`(`status`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `job_escrow_payments` ADD CONSTRAINT `job_escrow_payments_milestone_id_fkey` FOREIGN KEY (`milestone_id`) REFERENCES `job_milestones`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_escrow_payments` ADD CONSTRAINT `job_escrow_payments_contract_id_fkey` FOREIGN KEY (`contract_id`) REFERENCES `job_contracts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_escrow_payments` ADD CONSTRAINT `job_escrow_payments_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_wallets` ADD CONSTRAINT `job_wallets_profile_id_fkey` FOREIGN KEY (`profile_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_ledger_entries` ADD CONSTRAINT `job_ledger_entries_profile_id_fkey` FOREIGN KEY (`profile_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_withdrawals` ADD CONSTRAINT `job_withdrawals_profile_id_fkey` FOREIGN KEY (`profile_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_deliveries` ADD CONSTRAINT `job_deliveries_milestone_id_fkey` FOREIGN KEY (`milestone_id`) REFERENCES `job_milestones`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_deliveries` ADD CONSTRAINT `job_deliveries_contract_id_fkey` FOREIGN KEY (`contract_id`) REFERENCES `job_contracts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_deliveries` ADD CONSTRAINT `job_deliveries_freelancer_id_fkey` FOREIGN KEY (`freelancer_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_delivery_attachments` ADD CONSTRAINT `job_delivery_attachments_delivery_id_fkey` FOREIGN KEY (`delivery_id`) REFERENCES `job_deliveries`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_delivery_attachments` ADD CONSTRAINT `job_delivery_attachments_file_id_fkey` FOREIGN KEY (`file_id`) REFERENCES `job_files`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_reviews` ADD CONSTRAINT `job_reviews_contract_id_fkey` FOREIGN KEY (`contract_id`) REFERENCES `job_contracts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_reviews` ADD CONSTRAINT `job_reviews_from_id_fkey` FOREIGN KEY (`from_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_reviews` ADD CONSTRAINT `job_reviews_to_id_fkey` FOREIGN KEY (`to_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_disputes` ADD CONSTRAINT `job_disputes_contract_id_fkey` FOREIGN KEY (`contract_id`) REFERENCES `job_contracts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_disputes` ADD CONSTRAINT `job_disputes_milestone_id_fkey` FOREIGN KEY (`milestone_id`) REFERENCES `job_milestones`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_disputes` ADD CONSTRAINT `job_disputes_opened_by_id_fkey` FOREIGN KEY (`opened_by_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
