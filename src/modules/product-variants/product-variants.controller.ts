import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { ProductVariantsService } from './product-variants.service';
import {
  CreateProductVariantDto,
  UpdateProductVariantDto,
  ProductVariantResponseDto,
} from './dtos/product-variant.dto';
import { Auth } from 'src/common/decorators/auth.decorator';
import { Roles } from 'src/common/decorators/roles.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { AuthenticatedRequest } from 'src/common/guards/jwt-auth.guard';

@ApiTags('Product Variants')
@Controller('product-variants')
@Auth()
export class ProductVariantsController {
  constructor(private productVariantsService: ProductVariantsService) {}

  @Post()
  @Roles('ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new product variant' })
  @ApiResponse({ status: 201, type: ProductVariantResponseDto })
  async create(
    @Body() createProductVariantDto: CreateProductVariantDto,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<ProductVariantResponseDto> {
    return this.productVariantsService.create(
      user.companyId,
      createProductVariantDto,
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get all product variants' })
  @ApiResponse({ status: 200, type: [ProductVariantResponseDto] })
  async findAll(
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<ProductVariantResponseDto[]> {
    return this.productVariantsService.findAll(user.companyId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get variant by ID' })
  @ApiParam({ name: 'id', description: 'Variant ID' })
  @ApiResponse({ status: 200, type: ProductVariantResponseDto })
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<ProductVariantResponseDto> {
    return this.productVariantsService.findOne(id, user.companyId);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update product variant' })
  @ApiResponse({ status: 200, type: ProductVariantResponseDto })
  async update(
    @Param('id') id: string,
    @Body() updateProductVariantDto: UpdateProductVariantDto,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<ProductVariantResponseDto> {
    return this.productVariantsService.update(
      id,
      user.companyId,
      updateProductVariantDto,
    );
  }

  @Patch(':id/deactivate')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deactivate product variant' })
  @ApiResponse({ status: 200, type: ProductVariantResponseDto })
  async deactivate(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<ProductVariantResponseDto> {
    return this.productVariantsService.deactivate(id, user.companyId);
  }
}
