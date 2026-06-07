import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateCustomerDto,
  UpdateCustomerDto,
  CustomerResponseDto,
} from './dtos/customer.dto';

@Injectable()
export class CustomersService {
  constructor(private prisma: PrismaService) {}

  async create(
    companyId: string,
    dto: CreateCustomerDto,
  ): Promise<CustomerResponseDto> {
    const { documentType, documentNumber, fullName, email, phone, address } = dto;

    if (documentNumber) {
      if (!documentType) {
        throw new BadRequestException(
          'documentType es requerido si se provee documentNumber',
        );
      }

      // Validar si el cliente ya existe para esta empresa
      const existing = await this.prisma.customer.findFirst({
        where: {
          companyId,
          documentType,
          documentNumber,
          active: true,
        },
      });

      if (existing) {
        throw new BadRequestException(
          `Ya existe un cliente con documento ${documentType} ${documentNumber} en esta empresa`,
        );
      }
    }

    const customer = await this.prisma.customer.create({
      data: {
        companyId,
        documentType,
        documentNumber,
        fullName,
        email,
        phone,
        address,
      },
    });

    return this.mapToResponseDto(customer);
  }

  async findAll(companyId: string): Promise<CustomerResponseDto[]> {
    const customers = await this.prisma.customer.findMany({
      where: { companyId, active: true },
      orderBy: { createdAt: 'desc' },
    });

    return customers.map((c) => this.mapToResponseDto(c));
  }

  async findOne(id: string, companyId: string): Promise<CustomerResponseDto> {
    const customer = await this.prisma.customer.findFirst({
      where: { id, companyId, active: true },
    });

    if (!customer) {
      throw new NotFoundException('Cliente no encontrado');
    }

    return this.mapToResponseDto(customer);
  }

  async searchByDocument(
    companyId: string,
    document: string,
    queryExternal = false,
  ): Promise<any> {
    // 1. Buscar en base de datos local
    const localCustomer = await this.prisma.customer.findFirst({
      where: {
        companyId,
        documentNumber: document,
        active: true,
      },
    });

    if (localCustomer) {
      return this.mapToResponseDto(localCustomer);
    }

    // 2. Si no existe localmente y se pide consulta externa
    if (queryExternal) {
      let type = '';
      if (document.length === 8) {
        type = 'dni';
      } else if (document.length === 11) {
        type = 'ruc';
      } else {
        throw new BadRequestException(
          'El documento debe tener 8 dígitos (DNI) u 11 dígitos (RUC) para consulta externa',
        );
      }

      try {
        const response = await fetch(
          `https://api-identidad-saas.onrender.com/api/v1/${type}/${document}`,
        );

        if (response.ok) {
          const data = (await response.json()) as Record<string, any>;
          let fullName = '';

          // Manejar estructura de respuesta de DNI/RUC
          if (data.nombreCompleto) {
            fullName = data.nombreCompleto;
          } else if (data.razonSocial) {
            fullName = data.razonSocial;
          } else if (data.nombres) {
            fullName = `${data.nombres} ${data.apellidoPaterno || ''} ${data.apellidoMaterno || ''}`
              .trim()
              .replace(/\s+/g, ' ');
          } else if (data.nombre) {
            fullName = data.nombre;
          } else if (data.data?.nombreCompleto) {
            fullName = data.data.nombreCompleto;
          } else if (data.data?.razonSocial) {
            fullName = data.data.razonSocial;
          }

          if (fullName) {
            return {
              documentType: type.toUpperCase(),
              documentNumber: document,
              fullName,
              isExternalResult: true,
            };
          }
        }
      } catch (error) {
        // Log error y continuar para lanzar NotFound
        console.error('Error consultando API externa de identidad:', error);
      }
    }

    throw new NotFoundException('Cliente no encontrado en la base de datos');
  }

  async update(
    id: string,
    companyId: string,
    dto: UpdateCustomerDto,
  ): Promise<CustomerResponseDto> {
    const customer = await this.prisma.customer.findFirst({
      where: { id, companyId, active: true },
    });

    if (!customer) {
      throw new NotFoundException('Cliente no encontrado');
    }

    const { documentType, documentNumber, ...rest } = dto;

    if (documentNumber && documentNumber !== customer.documentNumber) {
      const nextType = documentType || customer.documentType;
      if (!nextType) {
        throw new BadRequestException(
          'documentType es requerido si se provee documentNumber',
        );
      }

      // Validar unicidad
      const existing = await this.prisma.customer.findFirst({
        where: {
          companyId,
          documentType: nextType,
          documentNumber,
          active: true,
          NOT: { id },
        },
      });

      if (existing) {
        throw new BadRequestException(
          `Ya existe otro cliente con documento ${nextType} ${documentNumber} en esta empresa`,
        );
      }
    }

    const updated = await this.prisma.customer.update({
      where: { id },
      data: {
        documentType: documentType !== undefined ? documentType : customer.documentType,
        documentNumber: documentNumber !== undefined ? documentNumber : customer.documentNumber,
        ...rest,
      },
    });

    return this.mapToResponseDto(updated);
  }

  async remove(id: string, companyId: string): Promise<CustomerResponseDto> {
    const customer = await this.prisma.customer.findFirst({
      where: { id, companyId, active: true },
    });

    if (!customer) {
      throw new NotFoundException('Cliente no encontrado');
    }

    // Soft delete
    const deleted = await this.prisma.customer.update({
      where: { id },
      data: { active: false },
    });

    return this.mapToResponseDto(deleted);
  }

  private mapToResponseDto(customer: any): CustomerResponseDto {
    return {
      id: customer.id,
      companyId: customer.companyId,
      documentType: customer.documentType || undefined,
      documentNumber: customer.documentNumber || undefined,
      fullName: customer.fullName,
      email: customer.email || undefined,
      phone: customer.phone || undefined,
      address: customer.address || undefined,
      active: customer.active,
      createdAt: customer.createdAt,
      updatedAt: customer.updatedAt,
    };
  }
}
