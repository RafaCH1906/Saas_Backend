import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  HttpStatus,
  HttpCode,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiHeader,
} from '@nestjs/swagger';
import { CompaniesService } from './companies.service';
import {
  CreateCompanyDto,
  UpdateCompanyDto,
  CompanyResponseDto,
} from './dtos/company.dto';
import { Auth } from 'src/common/decorators/auth.decorator';
import { Roles } from 'src/common/decorators/roles.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { OnboardingGuard } from 'src/common/guards/onboarding.guard';
import { AuthenticatedRequest } from 'src/common/guards/jwt-auth.guard';

@ApiTags('Companies')
@Controller('companies')
export class CompaniesController {
  constructor(private companiesService: CompaniesService) {}

  @Post()
  @UseGuards(OnboardingGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiHeader({
    name: 'x-onboarding-key',
    description: 'Clave de registro inicial (ONBOARDING_API_KEY)',
    required: true,
  })
  @ApiOperation({ summary: 'Registrar nueva empresa (onboarding)' })
  @ApiResponse({ status: 201, type: CompanyResponseDto })
  async create(
    @Body() createCompanyDto: CreateCompanyDto,
  ): Promise<CompanyResponseDto> {
    return this.companiesService.create(createCompanyDto);
  }

  @Get('me')
  @Auth()
  @ApiOperation({ summary: 'Obtener la empresa del usuario autenticado' })
  @ApiResponse({ status: 200, type: CompanyResponseDto })
  async findMine(
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<CompanyResponseDto> {
    return this.companiesService.findMine(user.companyId);
  }

  @Patch(':id')
  @Auth()
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Actualizar empresa propia' })
  @ApiParam({ name: 'id', description: 'Company ID' })
  @ApiResponse({ status: 200, type: CompanyResponseDto })
  async update(
    @Param('id') id: string,
    @Body() updateCompanyDto: UpdateCompanyDto,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<CompanyResponseDto> {
    return this.companiesService.update(id, user.companyId, updateCompanyDto);
  }
}
