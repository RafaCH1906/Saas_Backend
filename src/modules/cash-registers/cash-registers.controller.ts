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
import { CashRegistersService } from './cash-registers.service';
import {
  OpenCashRegisterDto,
  CloseCashRegisterDto,
  CashRegisterResponseDto,
} from './dtos/cash-register.dto';
import { Auth } from 'src/common/decorators/auth.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { AuthenticatedRequest } from 'src/common/guards/jwt-auth.guard';

@ApiTags('Cash Registers')
@Controller('cash-registers')
@Auth()
export class CashRegistersController {
  constructor(private readonly cashRegistersService: CashRegistersService) {}

  @Post('open')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Open a new cash register for a store' })
  @ApiResponse({ status: 201, type: CashRegisterResponseDto })
  async open(
    @Body() openDto: OpenCashRegisterDto,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<CashRegisterResponseDto> {
    return this.cashRegistersService.open(user.companyId, user, openDto);
  }

  @Post(':id/close')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Close an open cash register' })
  @ApiParam({ name: 'id', description: 'Cash Register ID' })
  @ApiResponse({ status: 200, type: CashRegisterResponseDto })
  async close(
    @Param('id') id: string,
    @Body() closeDto: CloseCashRegisterDto,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<CashRegisterResponseDto> {
    return this.cashRegistersService.close(id, user.companyId, user, closeDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all cash registers (filtered by role constraints)' })
  @ApiResponse({ status: 200, type: [CashRegisterResponseDto] })
  async findAll(
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<CashRegisterResponseDto[]> {
    return this.cashRegistersService.findAll(user.companyId, user);
  }

  @Get('current')
  @ApiOperation({ summary: 'Get current active (open) cash register' })
  @ApiQuery({ name: 'storeId', required: false, description: 'Store ID (required for ADMIN)' })
  @ApiResponse({ status: 200, type: CashRegisterResponseDto })
  async getCurrent(
    @Query('storeId') storeId: string,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<CashRegisterResponseDto> {
    return this.cashRegistersService.getCurrentActive(user.companyId, user, storeId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get cash register by ID' })
  @ApiParam({ name: 'id', description: 'Cash Register ID' })
  @ApiResponse({ status: 200, type: CashRegisterResponseDto })
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<CashRegisterResponseDto> {
    return this.cashRegistersService.findOne(id, user.companyId, user);
  }
}
