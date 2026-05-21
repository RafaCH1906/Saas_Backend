import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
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
  StockAdjustmentDto,
  InventoryMovementResponseDto,
} from './dtos/inventory.dto';
import { Auth } from 'src/common/decorators/auth.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { Roles } from 'src/common/decorators/roles.decorator';
import { AuthenticatedRequest } from 'src/common/guards/jwt-auth.guard';

@ApiTags('Inventory')
@Controller('inventory')
@Auth()
export class InventoryController {
  constructor(private inventoryService: InventoryService) {}

  @Post()
  @Roles('ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create inventory for a variant in a store' })
  @ApiResponse({ status: 201, type: InventoryResponseDto })
  async create(
    @Body() createInventoryDto: CreateInventoryDto,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<InventoryResponseDto> {
    return this.inventoryService.create(user.companyId, createInventoryDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all inventory' })
  @ApiQuery({ name: 'storeId', required: false })
  @ApiResponse({ status: 200, type: [InventoryResponseDto] })
  async findAll(
    @Query('storeId') storeId: string | undefined,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<InventoryResponseDto[]> {
    if (storeId) {
      return this.inventoryService.findByStore(storeId, user.companyId, user);
    }
    return this.inventoryService.findAll(user.companyId, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get inventory by ID' })
  @ApiParam({ name: 'id', description: 'Inventory ID' })
  @ApiResponse({ status: 200, type: InventoryResponseDto })
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<InventoryResponseDto> {
    return this.inventoryService.findOne(id, user.companyId, user);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update minimum stock' })
  @ApiResponse({ status: 200, type: InventoryResponseDto })
  async update(
    @Param('id') id: string,
    @Body() updateInventoryDto: UpdateInventoryDto,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<InventoryResponseDto> {
    return this.inventoryService.updateMinimumStock(
      id,
      user.companyId,
      user,
      updateInventoryDto,
    );
  }

  @Post(':id/stock-adjustments')
  @Roles('ADMIN', 'VENDEDOR')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registrar movimiento de stock' })
  @ApiResponse({ status: 201, type: InventoryMovementResponseDto })
  async adjustStock(
    @Param('id') id: string,
    @Body() dto: StockAdjustmentDto,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<InventoryMovementResponseDto> {
    return this.inventoryService.adjustStock(
      id,
      user.companyId,
      user.sub,
      user,
      dto,
    );
  }

  @Get(':id/movements')
  @ApiOperation({ summary: 'Historial de movimientos de inventario' })
  @ApiResponse({ status: 200, type: [InventoryMovementResponseDto] })
  async listMovements(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<InventoryMovementResponseDto[]> {
    return this.inventoryService.listMovements(id, user.companyId, user);
  }
}
