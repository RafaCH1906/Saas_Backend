import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { SalesService } from './sales.service';
import {
  CreateSaleDto,
  SaleResponseDto,
} from './dtos/sale.dto';
import { Auth } from 'src/common/decorators/auth.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { AuthenticatedRequest } from 'src/common/guards/jwt-auth.guard';

@ApiTags('Sales')
@Controller('sales')
@Auth()
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new sale (full transaction)' })
  @ApiResponse({ status: 201, type: SaleResponseDto })
  async create(
    @Body() createSaleDto: CreateSaleDto,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<SaleResponseDto> {
    return this.salesService.create(user.companyId, user, createSaleDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all sales (filterable by store and date range)' })
  @ApiQuery({ name: 'storeId', required: false, description: 'Filter by store' })
  @ApiQuery({ name: 'from', required: false, description: 'From date (ISO 8601)' })
  @ApiQuery({ name: 'to', required: false, description: 'To date (ISO 8601)' })
  @ApiResponse({ status: 200, type: [SaleResponseDto] })
  async findAll(
    @Query('storeId') storeId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<SaleResponseDto[]> {
    return this.salesService.findAll(user.companyId, user, { storeId, from, to });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get sale by ID (with items, payments)' })
  @ApiParam({ name: 'id', description: 'Sale ID' })
  @ApiResponse({ status: 200, type: SaleResponseDto })
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<SaleResponseDto> {
    return this.salesService.findOne(id, user.companyId, user);
  }
}
