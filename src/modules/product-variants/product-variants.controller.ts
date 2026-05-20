import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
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

@ApiTags('Product Variants')
@Controller('product-variants')
@Auth()
export class ProductVariantsController {
  constructor(private productVariantsService: ProductVariantsService) {}

  @Post()
  @Roles('ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new product variant' })
  @ApiResponse({
    status: 201,
    description: 'Variant created successfully',
    type: ProductVariantResponseDto,
  })
  async create(
    @Body() createProductVariantDto: CreateProductVariantDto,
  ): Promise<ProductVariantResponseDto> {
    return this.productVariantsService.create(createProductVariantDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all product variants' })
  @ApiResponse({
    status: 200,
    description: 'List of variants',
    type: [ProductVariantResponseDto],
  })
  async findAll(): Promise<ProductVariantResponseDto[]> {
    return this.productVariantsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get variant by ID' })
  @ApiParam({ name: 'id', description: 'Variant ID' })
  @ApiResponse({
    status: 200,
    description: 'Variant found',
    type: ProductVariantResponseDto,
  })
  async findOne(@Param('id') id: string): Promise<ProductVariantResponseDto> {
    return this.productVariantsService.findOne(id);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update product variant' })
  @ApiParam({ name: 'id', description: 'Variant ID' })
  @ApiResponse({
    status: 200,
    description: 'Variant updated successfully',
    type: ProductVariantResponseDto,
  })
  async update(
    @Param('id') id: string,
    @Body() updateProductVariantDto: UpdateProductVariantDto,
  ): Promise<ProductVariantResponseDto> {
    return this.productVariantsService.update(id, updateProductVariantDto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete product variant' })
  @ApiParam({ name: 'id', description: 'Variant ID' })
  @ApiResponse({
    status: 204,
    description: 'Variant deleted successfully',
  })
  async delete(@Param('id') id: string): Promise<void> {
    return this.productVariantsService.delete(id);
  }
}
