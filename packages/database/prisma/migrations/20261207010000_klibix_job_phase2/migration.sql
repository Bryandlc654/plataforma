-- Klibix Job, fase 2: perfiles públicos, proyectos, propuestas y proyectos guardados.

-- AlterTable
ALTER TABLE `job_profiles`
    ADD COLUMN `public_slug` VARCHAR(191) NULL,
    ADD COLUMN `is_public` BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE UNIQUE INDEX `job_profiles_public_slug_key` ON `job_profiles`(`public_slug`);

-- CreateIndex
CREATE INDEX `job_profiles_role_is_public_idx` ON `job_profiles`(`role`, `is_public`);

-- CreateTable
CREATE TABLE `job_projects` (
    `id` VARCHAR(191) NOT NULL,
    `client_id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` TEXT NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `skills` JSON NULL,
    `budget_type` VARCHAR(191) NOT NULL DEFAULT 'fixed',
    `budget_amount` DECIMAL(10, 2) NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `deadline` DATETIME(3) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'open',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `job_projects_status_category_created_at_idx`(`status`, `category`, `created_at`),
    INDEX `job_projects_client_id_idx`(`client_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_project_attachments` (
    `id` VARCHAR(191) NOT NULL,
    `project_id` VARCHAR(191) NOT NULL,
    `file_id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `job_project_attachments_file_id_key`(`file_id`),
    INDEX `job_project_attachments_project_id_idx`(`project_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_proposals` (
    `id` VARCHAR(191) NOT NULL,
    `project_id` VARCHAR(191) NOT NULL,
    `freelancer_id` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `delivery_days` INTEGER NOT NULL,
    `cover_letter` TEXT NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'submitted',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `job_proposals_project_id_freelancer_id_key`(`project_id`, `freelancer_id`),
    INDEX `job_proposals_freelancer_id_created_at_idx`(`freelancer_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_saved_projects` (
    `id` VARCHAR(191) NOT NULL,
    `profile_id` VARCHAR(191) NOT NULL,
    `project_id` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `job_saved_projects_profile_id_project_id_key`(`profile_id`, `project_id`),
    INDEX `job_saved_projects_profile_id_created_at_idx`(`profile_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `job_projects` ADD CONSTRAINT `job_projects_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_project_attachments` ADD CONSTRAINT `job_project_attachments_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `job_projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_project_attachments` ADD CONSTRAINT `job_project_attachments_file_id_fkey` FOREIGN KEY (`file_id`) REFERENCES `job_files`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_proposals` ADD CONSTRAINT `job_proposals_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `job_projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_proposals` ADD CONSTRAINT `job_proposals_freelancer_id_fkey` FOREIGN KEY (`freelancer_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_saved_projects` ADD CONSTRAINT `job_saved_projects_profile_id_fkey` FOREIGN KEY (`profile_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_saved_projects` ADD CONSTRAINT `job_saved_projects_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `job_projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
