import { Module } from "@nestjs/common";
import { PlatformModule } from "../platform/platform.module";
import { MediaModule } from "../media/media.module";
import { JobAdminController, JobController } from "./job.controller";
import { JobMarketController } from "./job-market.controller";
import { JobChatController } from "./job-chat.controller";
import { JobContractsController } from "./job-contracts.controller";
import { JobFinanceController } from "./job-finance.controller";
import { JobDeliveryController } from "./job-delivery.controller";
import { JobAdminFinanceController } from "./job-admin-finance.controller";
import { JobService } from "./job.service";
import { JobMarketService } from "./job-market.service";
import { JobChatService } from "./job-chat.service";
import { JobContractsService } from "./job-contracts.service";
import { JobFinanceService } from "./job-finance.service";
import { JobDeliveryService } from "./job-delivery.service";
import { JobReviewsService } from "./job-reviews.service";
import { JobDisputesService } from "./job-disputes.service";
import { JobFilesService } from "./job-files.service";

@Module({
  imports: [PlatformModule, MediaModule],
  controllers: [
    JobAdminController,
    JobController,
    JobMarketController,
    JobChatController,
    JobContractsController,
    JobFinanceController,
    JobDeliveryController,
    JobAdminFinanceController,
  ],
  providers: [
    JobService,
    JobMarketService,
    JobChatService,
    JobContractsService,
    JobFinanceService,
    JobDeliveryService,
    JobReviewsService,
    JobDisputesService,
    JobFilesService,
  ],
  exports: [JobService, JobMarketService, JobChatService, JobContractsService, JobFinanceService, JobDeliveryService, JobReviewsService, JobDisputesService],
})
export class JobModule {}
