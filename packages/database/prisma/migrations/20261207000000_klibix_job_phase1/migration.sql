-- Klibix Job, fase 1: perfiles, archivos privados, certificaciones y verificación de identidad.

-- CreateTable
CREATE TABLE `job_profiles` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `tenant_id` VARCHAR(191) NOT NULL,
    `role` VARCHAR(191) NOT NULL,
    `display_name` VARCHAR(191) NOT NULL,
    `headline` VARCHAR(191) NULL,
    `bio` TEXT NULL,
    `category` VARCHAR(191) NULL,
    `skills` JSON NULL,
    `hourly_rate` DECIMAL(10, 2) NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `languages` JSON NULL,
    `portfolio` JSON NULL,
    `company_name` VARCHAR(191) NULL,
    `country` VARCHAR(191) NULL,
    `city` VARCHAR(191) NULL,
    `avatar_url` VARCHAR(191) NULL,
    `identity_status` VARCHAR(191) NOT NULL DEFAULT 'none',
    `identity_verified_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `job_profiles_user_id_key`(`user_id`),
    INDEX `job_profiles_role_category_idx`(`role`, `category`),
    INDEX `job_profiles_tenant_id_idx`(`tenant_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_files` (
    `id` VARCHAR(191) NOT NULL,
    `owner_id` VARCHAR(191) NOT NULL,
    `purpose` VARCHAR(191) NOT NULL,
    `storage_key` VARCHAR(255) NOT NULL,
    `mime_type` VARCHAR(191) NOT NULL,
    `size` INTEGER NOT NULL,
    `original_name` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `job_files_storage_key_key`(`storage_key`),
    INDEX `job_files_owner_id_idx`(`owner_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_credentials` (
    `id` VARCHAR(191) NOT NULL,
    `profile_id` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL DEFAULT 'certification',
    `title` VARCHAR(191) NOT NULL,
    `issuer` VARCHAR(191) NOT NULL,
    `issued_at` DATETIME(3) NULL,
    `expires_at` DATETIME(3) NULL,
    `credential_id` VARCHAR(191) NULL,
    `credential_url` VARCHAR(500) NULL,
    `file_id` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'pending',
    `review_note` VARCHAR(500) NULL,
    `reviewed_by` VARCHAR(191) NULL,
    `reviewed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `job_credentials_profile_id_idx`(`profile_id`),
    INDEX `job_credentials_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_identity_checks` (
    `id` VARCHAR(191) NOT NULL,
    `profile_id` VARCHAR(191) NOT NULL,
    `document_type` VARCHAR(191) NOT NULL,
    `document_number` TEXT NOT NULL,
    `document_last4` VARCHAR(8) NOT NULL,
    `country` VARCHAR(191) NOT NULL,
    `full_name` VARCHAR(191) NOT NULL,
    `birth_date` DATETIME(3) NULL,
    `front_file_id` VARCHAR(191) NOT NULL,
    `back_file_id` VARCHAR(191) NULL,
    `selfie_file_id` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'pending',
    `review_note` VARCHAR(500) NULL,
    `reviewed_by` VARCHAR(191) NULL,
    `reviewed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `job_identity_checks_profile_id_idx`(`profile_id`),
    INDEX `job_identity_checks_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `job_profiles` ADD CONSTRAINT `job_profiles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_profiles` ADD CONSTRAINT `job_profiles_tenant_id_fkey` FOREIGN KEY (`tenant_id`) REFERENCES `tenants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_files` ADD CONSTRAINT `job_files_owner_id_fkey` FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_credentials` ADD CONSTRAINT `job_credentials_profile_id_fkey` FOREIGN KEY (`profile_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `job_identity_checks` ADD CONSTRAINT `job_identity_checks_profile_id_fkey` FOREIGN KEY (`profile_id`) REFERENCES `job_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

