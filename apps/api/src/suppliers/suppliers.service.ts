import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Supplier } from '@prisma/client';
import { SupplierDto } from '@inventory/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';

export interface SupplierFilters {
  search?: string;
  isActive?: boolean;
}

@Injectable()
export class SuppliersService {
  constructor(private readonly prisma: PrismaService) {}

  private toSupplierDto(supplier: Supplier): SupplierDto {
    return {
      id: supplier.id,
      name: supplier.name,
      contactPerson: supplier.contactPerson,
      email: supplier.email,
      phone: supplier.phone,
      address: supplier.address,
      isActive: supplier.isActive,
      createdAt: supplier.createdAt.toISOString(),
      updatedAt: supplier.updatedAt.toISOString(),
    };
  }

  async findAll(filters: SupplierFilters): Promise<SupplierDto[]> {
    const where: Prisma.SupplierWhereInput = {};
    if (filters.search) {
      where.name = { contains: filters.search, mode: 'insensitive' };
    }
    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    const suppliers = await this.prisma.supplier.findMany({
      where,
      orderBy: { name: 'asc' },
    });
    return suppliers.map((supplier) => this.toSupplierDto(supplier));
  }

  async findOne(id: string): Promise<SupplierDto> {
    const supplier = await this.prisma.supplier.findUnique({ where: { id } });
    if (!supplier) {
      throw new NotFoundException(`Supplier ${id} not found`);
    }
    return this.toSupplierDto(supplier);
  }

  async create(dto: CreateSupplierDto): Promise<SupplierDto> {
    const supplier = await this.prisma.supplier.create({
      data: {
        name: dto.name,
        contactPerson: dto.contactPerson,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
      },
    });
    return this.toSupplierDto(supplier);
  }

  async update(id: string, dto: UpdateSupplierDto): Promise<SupplierDto> {
    await this.findOne(id);
    const supplier = await this.prisma.supplier.update({
      where: { id },
      data: {
        name: dto.name,
        contactPerson: dto.contactPerson,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
        isActive: dto.isActive,
      },
    });
    return this.toSupplierDto(supplier);
  }

  async deactivate(id: string): Promise<SupplierDto> {
    await this.findOne(id);
    const supplier = await this.prisma.supplier.update({
      where: { id },
      data: { isActive: false },
    });
    return this.toSupplierDto(supplier);
  }
}
