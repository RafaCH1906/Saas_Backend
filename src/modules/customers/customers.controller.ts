import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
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
import { CustomersService } from './customers.service';
import {
  CreateCustomerDto,
  UpdateCustomerDto,
  CustomerResponseDto,
} from './dtos/customer.dto';
import { Auth } from 'src/common/decorators/auth.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { AuthenticatedRequest } from 'src/common/guards/jwt-auth.guard';

@ApiTags('Customers')
@Controller('customers')
@Auth()
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new customer' })
  @ApiResponse({ status: 201, type: CustomerResponseDto })
  async create(
    @Body() createCustomerDto: CreateCustomerDto,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<CustomerResponseDto> {
    return this.customersService.create(user.companyId, createCustomerDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all customers' })
  @ApiResponse({ status: 200, type: [CustomerResponseDto] })
  async findAll(
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<CustomerResponseDto[]> {
    return this.customersService.findAll(user.companyId);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search customer by document number' })
  @ApiQuery({ name: 'document', description: 'DNI or RUC number' })
  @ApiQuery({
    name: 'queryExternal',
    required: false,
    type: Boolean,
    description: 'Whether to query external API if not found locally',
  })
  @ApiResponse({ status: 200 })
  async search(
    @Query('document') document: string,
    @Query('queryExternal') queryExternal?: boolean,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ) {
    const shouldQueryExternal = String(queryExternal) === 'true';
    return this.customersService.searchByDocument(
      user.companyId,
      document,
      shouldQueryExternal,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get customer by ID' })
  @ApiParam({ name: 'id', description: 'Customer ID' })
  @ApiResponse({ status: 200, type: CustomerResponseDto })
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<CustomerResponseDto> {
    return this.customersService.findOne(id, user.companyId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update customer' })
  @ApiParam({ name: 'id', description: 'Customer ID' })
  @ApiResponse({ status: 200, type: CustomerResponseDto })
  async update(
    @Param('id') id: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<CustomerResponseDto> {
    return this.customersService.update(id, user.companyId, updateCustomerDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete customer (soft delete)' })
  @ApiParam({ name: 'id', description: 'Customer ID' })
  @ApiResponse({ status: 200, type: CustomerResponseDto })
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedRequest['user'],
  ): Promise<CustomerResponseDto> {
    return this.customersService.remove(id, user.companyId);
  }
}
