import { Module } from "@nestjs/common";
import { SitesController } from "./sites.controller";
import { SitesService } from "./sites.service";
import { VercelService } from "./vercel.service";
import { GcpDomainsService } from "./gcp-domains.service";
import { CustomDomainsService } from "./custom-domains.service";

@Module({
  controllers: [SitesController],
  providers: [SitesService, VercelService, GcpDomainsService, CustomDomainsService],
  exports: [SitesService, CustomDomainsService],
})
export class SitesModule {}
