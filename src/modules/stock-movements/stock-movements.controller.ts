import {
  Controller,
  Get,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { StockMovementsService } from './stock-movements.service';
import { StockMovementResponseDto } from './dtos/stock-movement.dto';
import { Auth } from 'src/common/decorators/auth.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { AuthenticatedRequest } from 'src/common/guards/jwt-auth.guard';
import { InventoryMovementType } from '@prisma/client';

@ApiTags('Stock Movements')
@Controller('stock-movements')
@Auth()
export class StockMovementsController {
  constructor(private readonly stockMovementsService: StockMovementsService) {}

  @Get()
  @ApiOperation({ summary: 'Get stock movements (filterable by store, variant, type, date range)' })
  @ApiQuery({ name: 'storeId', required: false })
  @ApiQuery({ name: 'variantId', required: false })
  @ApiQuery({ name: 'type', required: false, enum: InventoryMovementType })
  @ApiQuery({ name: 'from', required: false, description: 'From date (ISO 8601)' })
  @ApiQuery({ name: 'to', required: false, description: 'To date (ISO 8601)' })
  @ApiResponse({ status: 200, type: [StockMovementResponseDto] })
  async findAll(
    @Query('storeId') storeId: string,
    @Query('variantId') variantId: string,
    @Query('type') type: InventoryMovementType,
    @Query('from') from: string,
    @Query('to') to: string,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<StockMovementResponseDto[]> {
    return this.stockMovementsService.findAll(user.companyId, user, {
      storeId,
      variantId,
      type,
      from,
      to,
    });
  }
}
