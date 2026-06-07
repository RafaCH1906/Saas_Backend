import {
  Controller,
  Get,
  Post,
  Body,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { ReturnsService } from './returns.service';
import {
  CreateReturnDto,
  ReturnResponseDto,
} from './dtos/return.dto';
import { Auth } from 'src/common/decorators/auth.decorator';
import { Roles } from 'src/common/decorators/roles.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { AuthenticatedRequest } from 'src/common/guards/jwt-auth.guard';

@ApiTags('Returns')
@Controller('returns')
@Auth()
export class ReturnsController {
  constructor(private readonly returnsService: ReturnsService) {}

  @Post()
  @Roles('ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Process a return for a sale (ADMIN only)' })
  @ApiResponse({ status: 201, type: ReturnResponseDto })
  async create(
    @Body() dto: CreateReturnDto,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<ReturnResponseDto> {
    return this.returnsService.create(user.companyId, user, dto);
  }

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Get all returns (ADMIN only)' })
  @ApiResponse({ status: 200, type: [ReturnResponseDto] })
  async findAll(
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<ReturnResponseDto[]> {
    return this.returnsService.findAll(user.companyId);
  }
}
