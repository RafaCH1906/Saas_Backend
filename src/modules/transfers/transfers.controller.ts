import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { TransfersService } from './transfers.service';
import {
  CreateTransferDto,
  TransferResponseDto,
} from './dtos/transfer.dto';
import { Auth } from 'src/common/decorators/auth.decorator';
import { Roles } from 'src/common/decorators/roles.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { AuthenticatedRequest } from 'src/common/guards/jwt-auth.guard';

@ApiTags('Transfers')
@Controller('transfers')
@Auth()
export class TransfersController {
  constructor(private readonly transfersService: TransfersService) {}

  @Post()
  @Roles('ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new stock transfer between stores (ADMIN only)' })
  @ApiResponse({ status: 201, type: TransferResponseDto })
  async create(
    @Body() dto: CreateTransferDto,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<TransferResponseDto> {
    return this.transfersService.create(user.companyId, user, dto);
  }

  @Post(':id/confirm')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirm a pending transfer (ADMIN only)' })
  @ApiParam({ name: 'id', description: 'Transfer ID' })
  @ApiResponse({ status: 200, type: TransferResponseDto })
  async confirm(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<TransferResponseDto> {
    return this.transfersService.confirm(id, user.companyId, user);
  }

  @Post(':id/cancel')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a pending transfer (ADMIN only)' })
  @ApiParam({ name: 'id', description: 'Transfer ID' })
  @ApiResponse({ status: 200, type: TransferResponseDto })
  async cancel(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<TransferResponseDto> {
    return this.transfersService.cancel(id, user.companyId, user);
  }

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Get all transfers (ADMIN only)' })
  @ApiResponse({ status: 200, type: [TransferResponseDto] })
  async findAll(
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<TransferResponseDto[]> {
    return this.transfersService.findAll(user.companyId);
  }
}
