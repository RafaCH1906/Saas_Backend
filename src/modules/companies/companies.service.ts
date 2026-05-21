import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateCompanyDto,
  UpdateCompanyDto,
  CompanyResponseDto,
} from './dtos/company.dto';
import { isValidPeruvianRuc } from 'src/common/utils/ruc.validator';

@Injectable()
export class CompaniesService {
  constructor(private prisma: PrismaService) {}

  async create(createCompanyDto: CreateCompanyDto): Promise<CompanyResponseDto> {
    const { ruc, legalName, tradeName, fiscalAddress, ubigeo } =
      createCompanyDto;

    if (!isValidPeruvianRuc(ruc)) {
      throw new BadRequestException('RUC inválido');
    }

    const existingCompany = await this.prisma.company.findUnique({
      where: { ruc },
    });

    if (existingCompany) {
      throw new BadRequestException('RUC already registered');
    }

    const company = await this.prisma.company.create({
      data: {
        ruc,
        legalName,
        tradeName,
        fiscalAddress,
        ubigeo,
      },
    });

    return this.mapToResponseDto(company);
  }

  async findMine(companyId: string): Promise<CompanyResponseDto> {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    return this.mapToResponseDto(company);
  }

  async update(
    companyId: string,
    requesterCompanyId: string,
    updateCompanyDto: UpdateCompanyDto,
  ): Promise<CompanyResponseDto> {
    if (companyId !== requesterCompanyId) {
      throw new ForbiddenException('No puedes modificar otra empresa');
    }

    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    if (updateCompanyDto.ruc && updateCompanyDto.ruc !== company.ruc) {
      if (!isValidPeruvianRuc(updateCompanyDto.ruc)) {
        throw new BadRequestException('RUC inválido');
      }
      const rucTaken = await this.prisma.company.findUnique({
        where: { ruc: updateCompanyDto.ruc },
      });
      if (rucTaken) {
        throw new BadRequestException('RUC already registered');
      }
    }

    const updatedCompany = await this.prisma.company.update({
      where: { id: companyId },
      data: updateCompanyDto,
    });

    return this.mapToResponseDto(updatedCompany);
  }

  private mapToResponseDto(company: {
    id: string;
    ruc: string;
    legalName: string;
    tradeName: string;
    fiscalAddress: string;
    ubigeo: string;
    currency: string;
    timezone: string;
    active: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): CompanyResponseDto {
    return {
      id: company.id,
      ruc: company.ruc,
      legalName: company.legalName,
      tradeName: company.tradeName,
      fiscalAddress: company.fiscalAddress,
      ubigeo: company.ubigeo,
      currency: company.currency,
      timezone: company.timezone,
      active: company.active,
      createdAt: company.createdAt,
      updatedAt: company.updatedAt,
    };
  }
}
