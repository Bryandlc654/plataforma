-- Klibix Job, fase 3: conversaciones, mensajes, ofertas, contratos e hitos.

-- CreateTable
CREATE TABLE `job_conversations` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `client_id` VARCHAR(191) NOT NULL,
    `freelancer_id` VARCHAR(191) NOT NULL,
    `project_id` VARCHAR(191) NULL,
    `last_message_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `job_conversations_key_key`(`key`),
    INDEX `job_conversations_client_id_last_message_at_idx`(`client_id`, `last_message_at`),
    INDEX `job_conversations_freelancer_id_last_message_at_idx`(`freelancer_id`, `last_message_at`),
    INDEX `job_conversations_project_id_idx`(`project_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_offers` (
    `id` VARCHAR(191) NOT NULL,
    `conversation_id` VARCHAR(191) NOT NULL,
    `from_id` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `delivery_days` INTEGER NOT NULL,
    `note` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'pending',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `job_offers_conversation_id_created_at_idx`(`conversation_id`, `created_at`),
    INDEX `job_offers_from_id_idx`(`from_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_messages` (
    `id` VARCHAR(191) NOT NULL,
    `conversation_id` VARCHAR(191) NOT NULL,
    `sender_id` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(191) NOT NULL DEFAULT 'text',
    `body` TEXT NOT NULL,
    `offer_id` VARCHAR(191) NULL,
    `read_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `job_messages_offer_id_key`(`offer_id`),
    INDEX `job_messages_conversation_id_created_at_idx`(`conversation_id`, `created_at`),
    INDEX `job_messages_sender_id_idx`(`sender_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_message_attachments` (
    `id` VARCHAR(191) NOT NULL,
    `message_id` VARCHAR(191) NOT NULL,
    `file_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `job_message_attachments_file_id_key`(`file_id`),
    INDEX `job_message_attachments_message_id_idx`(`message_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_contracts` (
    `id` VARCHAR(191) NOT NULL,
    `conversation_id` VARCHAR(191) NULL,
    `project_id` VARCHAR(191) NULL,
    `client_id` VARCHAR(191) NOT NULL,
    `freelancer_id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `scope` TEXT NOT NULL,
    `total_amount` DECIMAL(10, 2) NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `terms` TEXT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'draft',
    `version` INTEGER NOT NULL DEFAULT 1,
    `created_by_id` VARCHAR(191) NOT NULL,
    `client_accepted_at` DATETIME(3) NULL,
    `client_accepted_version` INTEGER NULL,
    `freelancer_accepted_at` DATETIME(3) NULL,
    `freelancer_accepted_version` INTEGER NULL,
    `activated_at` DATETIME(3) NULL,
    `completed_at` DATETIME(3) NULL,
    `cancelled_at` DATETIME(3) NULL,
    `cancel_reason` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `job_contracts_client_id_status_idx`(`client_id`, `status`),
    INDEX `job_contracts_freelancer_id_status_idx`(`freelancer_id`, `status`),
    INDEX `job_contracts_conversation_id_idx`(`conversation_id`),
    INDEX `job_contracts_project_id_idx`(`project_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_milestones` (
    `id` VARCHAR(191) NOT NULL,
    `contract_id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `due_date` DATETIME(3) NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `status` VARCHAR(191) NOT NULL DEFAULT 'pending',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `job_milestones_contract_id_sort_order_idx`(`contract_id`, `sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_contract_versions` (
    `id` VARCHAR(191) NOT NULL,
    `contract_id` VARCHAR(191) NOT NULL,
    `version` INTEGER NOT NULL,
    `snapshot` JSON NOT NULL,
    `created_by_id` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `job_contract_versions_contract_id_version_key`(`contract_id`, `version`),
    INDEX `job_contract_versions_contract_id_created_at_idx`(`contract_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `job_conversations` ADD CONSTRAINT `job_conversations_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_conversations` ADD CONSTRAINT `job_conversations_freelancer_id_fkey` FOREIGN KEY (`freelancer_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_conversations` ADD CONSTRAINT `job_conversations_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `job_projects`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_offers` ADD CONSTRAINT `job_offers_conversation_id_fkey` FOREIGN KEY (`conversation_id`) REFERENCES `job_conversations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_offers` ADD CONSTRAINT `job_offers_from_id_fkey` FOREIGN KEY (`from_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_messages` ADD CONSTRAINT `job_messages_conversation_id_fkey` FOREIGN KEY (`conversation_id`) REFERENCES `job_conversations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_messages` ADD CONSTRAINT `job_messages_sender_id_fkey` FOREIGN KEY (`sender_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_messages` ADD CONSTRAINT `job_messages_offer_id_fkey` FOREIGN KEY (`offer_id`) REFERENCES `job_offers`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_message_attachments` ADD CONSTRAINT `job_message_attachments_message_id_fkey` FOREIGN KEY (`message_id`) REFERENCES `job_messages`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_message_attachments` ADD CONSTRAINT `job_message_attachments_file_id_fkey` FOREIGN KEY (`file_id`) REFERENCES `job_files`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_contracts` ADD CONSTRAINT `job_contracts_conversation_id_fkey` FOREIGN KEY (`conversation_id`) REFERENCES `job_conversations`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_contracts` ADD CONSTRAINT `job_contracts_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `job_projects`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_contracts` ADD CONSTRAINT `job_contracts_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_contracts` ADD CONSTRAINT `job_contracts_freelancer_id_fkey` FOREIGN KEY (`freelancer_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_contracts` ADD CONSTRAINT `job_contracts_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_milestones` ADD CONSTRAINT `job_milestones_contract_id_fkey` FOREIGN KEY (`contract_id`) REFERENCES `job_contracts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_contract_versions` ADD CONSTRAINT `job_contract_versions_contract_id_fkey` FOREIGN KEY (`contract_id`) REFERENCES `job_contracts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_contract_versions` ADD CONSTRAINT `job_contract_versions_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
