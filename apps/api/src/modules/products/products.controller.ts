import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from "@nestjs/common";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../../shared/index";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { ProductsService } from "./products.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";

@ApiTags("products")
@Controller()
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ProductsController {
  constructor(private productsService: ProductsService) {}

  @RequirePermissions(PERMISSIONS.SITE_UPDATE)

  @Post("products")
  @ApiOperation({ summary: "Create product" })
  async create(@CurrentUser() user: any, @Body() body: any) {
    return this.productsService.create(user.tenantId, body);
  }

  @RequirePermissions(PERMISSIONS.SITE_READ)

  @Get("products")
  @ApiOperation({ summary: "List products" })
  async findAll(@CurrentUser() user: any, @Query("categoryId") categoryId?: string, @Query("skip") skip?: string, @Query("take") take?: string) {
    return this.productsService.findAll(user.tenantId, categoryId, { skip: Number(skip), take: Number(take) });
  }

  @RequirePermissions(PERMISSIONS.SITE_READ)

  @Get("products/:id")
  @ApiOperation({ summary: "Get product" })
  async findById(@Param("id") id: string, @CurrentUser() user: any) { return this.productsService.findById(id, user.tenantId); }

  @RequirePermissions(PERMISSIONS.SITE_UPDATE)

  @Put("products/:id")
  @ApiOperation({ summary: "Update product" })
  async update(@Param("id") id: string, @CurrentUser() user: any, @Body() body: any) { return this.productsService.update(id, user.tenantId, body); }

  @RequirePermissions(PERMISSIONS.SITE_UPDATE)

  @Delete("products/:id")
  @ApiOperation({ summary: "Delete product" })
  async remove(@Param("id") id: string, @CurrentUser() user: any) { return this.productsService.remove(id, user.tenantId); }

  @RequirePermissions(PERMISSIONS.SITE_READ)

  @Get("product-categories")
  @ApiOperation({ summary: "List categories" })
  async getCategories(@CurrentUser() user: any) { return this.productsService.getCategories(user.tenantId); }

  @RequirePermissions(PERMISSIONS.SITE_UPDATE)

  @Post("product-categories")
  @ApiOperation({ summary: "Create category" })
  async createCategory(@CurrentUser() user: any, @Body() body: any) { return this.productsService.createCategory(user.tenantId, body); }
}
