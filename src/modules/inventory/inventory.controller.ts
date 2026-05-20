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
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import {
  CreateInventoryDto,
  UpdateInventoryDto,
  InventoryResponseDto,
} from './dtos/inventory.dto';
import { Auth } from 'src/common/decorators/auth.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { Roles } from 'src/common/decorators/roles.decorator';

@ApiTags('Inventory')
@Controller('inventory')
@Auth()
export class InventoryController {
  constructor(private inventoryService: InventoryService) {}

  @Post()
  @Roles('ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create inventory for a variant in a store' })
  @ApiResponse({
    status: 201,
    description: 'Inventory created successfully',
    type: InventoryResponseDto,
  })
  async create(
    @Body() createInventoryDto: CreateInventoryDto,
    @CurrentUser() user: any,
  ): Promise<InventoryResponseDto> {
    return this.inventoryService.create(user.companyId, createInventoryDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all inventory' })
  @ApiQuery({
    name: 'storeId',
    description: 'Filter by store ID (optional)',
    required: false,
  })
  @ApiResponse({
    status: 200,
    description: 'List of inventory',
    type: [InventoryResponseDto],
  })
  async findAll(
    @Query('storeId') storeId?: string,
    @CurrentUser() user?: any,
  ): Promise<InventoryResponseDto[]> {
    if (storeId) {
      return this.inventoryService.findByStore(storeId, user.companyId);
    }
    return this.inventoryService.findAll(user.companyId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get inventory by ID' })
  @ApiParam({ name: 'id', description: 'Inventory ID' })
  @ApiResponse({
    status: 200,
    description: 'Inventory found',
    type: InventoryResponseDto,
  })
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ): Promise<InventoryResponseDto> {
    return this.inventoryService.findOne(id, user.companyId);
  }

  @Patch(':id')
  @Roles('ADMIN', 'VENDEDOR')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update inventory' })
  @ApiParam({ name: 'id', description: 'Inventory ID' })
  @ApiResponse({
    status: 200,
    description: 'Inventory updated successfully',
    type: InventoryResponseDto,
  })
  async update(
    @Param('id') id: string,
    @Body() updateInventoryDto: UpdateInventoryDto,
    @CurrentUser() user: any,
  ): Promise<InventoryResponseDto> {
    return this.inventoryService.update(id, user.companyId, updateInventoryDto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete inventory' })
  @ApiParam({ name: 'id', description: 'Inventory ID' })
  @ApiResponse({
    status: 204,
    description: 'Inventory deleted successfully',
  })
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ): Promise<void> {
    return this.inventoryService.delete(id, user.companyId);
  }
}
