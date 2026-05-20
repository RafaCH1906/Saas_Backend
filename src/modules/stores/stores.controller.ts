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
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { StoresService } from './stores.service';
import {
  CreateStoreDto,
  UpdateStoreDto,
  StoreResponseDto,
} from './dtos/store.dto';
import { Auth } from 'src/common/decorators/auth.decorator';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { Roles } from 'src/common/decorators/roles.decorator';

@ApiTags('Stores')
@Controller('stores')
@Auth()
export class StoresController {
  constructor(private storesService: StoresService) {}

  @Post()
  @Roles('ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new store' })
  @ApiResponse({
    status: 201,
    description: 'Store created successfully',
    type: StoreResponseDto,
  })
  async create(
    @Body() createStoreDto: CreateStoreDto,
    @CurrentUser() user: any,
  ): Promise<StoreResponseDto> {
    return this.storesService.create(user.companyId, createStoreDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all stores' })
  @ApiResponse({
    status: 200,
    description: 'List of stores',
    type: [StoreResponseDto],
  })
  async findAll(@CurrentUser() user: any): Promise<StoreResponseDto[]> {
    return this.storesService.findAll(user.companyId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get store by ID' })
  @ApiParam({ name: 'id', description: 'Store ID' })
  @ApiResponse({
    status: 200,
    description: 'Store found',
    type: StoreResponseDto,
  })
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ): Promise<StoreResponseDto> {
    return this.storesService.findOne(id, user.companyId);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update store' })
  @ApiParam({ name: 'id', description: 'Store ID' })
  @ApiResponse({
    status: 200,
    description: 'Store updated successfully',
    type: StoreResponseDto,
  })
  async update(
    @Param('id') id: string,
    @Body() updateStoreDto: UpdateStoreDto,
    @CurrentUser() user: any,
  ): Promise<StoreResponseDto> {
    return this.storesService.update(id, user.companyId, updateStoreDto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete store' })
  @ApiParam({ name: 'id', description: 'Store ID' })
  @ApiResponse({
    status: 204,
    description: 'Store deleted successfully',
  })
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ): Promise<void> {
    return this.storesService.delete(id, user.companyId);
  }
}
