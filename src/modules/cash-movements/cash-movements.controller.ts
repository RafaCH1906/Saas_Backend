import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  HttpStatus,
  HttpCode,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { CashMovementsService } from './cash-movements.service';
import {
  CreateCashMovementDto,
  CashMovementResponseDto,
} from './dtos/cash-movement.dto';
import { Auth } from 'src/common/decorators/auth.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { AuthenticatedRequest } from 'src/common/guards/jwt-auth.guard';

@ApiTags('Cash Movements')
@Controller('cash-movements')
@Auth()
export class CashMovementsController {
  constructor(private readonly cashMovementsService: CashMovementsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new cash register income/expense' })
  @ApiResponse({ status: 201, type: CashMovementResponseDto })
  async create(
    @Body() dto: CreateCashMovementDto,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<CashMovementResponseDto> {
    return this.cashMovementsService.create(user.companyId, user, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all movements of a cash register' })
  @ApiQuery({ name: 'cashRegisterId', required: true, description: 'Cash Register ID' })
  @ApiResponse({ status: 200, type: [CashMovementResponseDto] })
  async findAll(
    @Query('cashRegisterId') cashRegisterId: string,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<CashMovementResponseDto[]> {
    if (!cashRegisterId) {
      throw new BadRequestException('cashRegisterId es requerido');
    }
    return this.cashMovementsService.findAllByRegister(
      user.companyId,
      user,
      cashRegisterId,
    );
  }
}
