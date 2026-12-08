import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CompaniesRepository } from './companies.repository.js';
import {
  type CompanyResponseDto,
  toCompanyResponse,
} from './dto/company-response.dto.js';
import type { CreateCompanyDto } from './dto/create-company.dto.js';
import type { UpdateCompanyDto } from './dto/update-company.dto.js';

@Injectable()
export class CompaniesService {
  constructor(private readonly companiesRepository: CompaniesRepository) {}

  async findAll(): Promise<CompanyResponseDto[]> {
    const companies = await this.companiesRepository.findAll();
    return companies.map(toCompanyResponse);
  }

  async findOne(id: string): Promise<CompanyResponseDto> {
    const company = await this.companiesRepository.findById(id);
    if (!company) {
      throw new NotFoundException('Company not found');
    }
    return toCompanyResponse(company);
  }

  async create(input: CreateCompanyDto): Promise<CompanyResponseDto> {
    const name = input.name?.trim();
    if (!name) {
      throw new BadRequestException('Company name is required');
    }

    const company = await this.companiesRepository.create({
      name,
      domain: input.domain?.trim().toLowerCase(),
      industry: input.industry?.trim(),
      website: input.website?.trim(),
    });
    return toCompanyResponse(company);
  }

  async update(
    id: string,
    input: UpdateCompanyDto,
  ): Promise<CompanyResponseDto> {
    const company = await this.companiesRepository.update(id, {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.domain !== undefined
        ? { domain: input.domain ? input.domain.trim().toLowerCase() : null }
        : {}),
      ...(input.industry !== undefined
        ? { industry: input.industry ? input.industry.trim() : null }
        : {}),
      ...(input.website !== undefined
        ? { website: input.website ? input.website.trim() : null }
        : {}),
    });
    return toCompanyResponse(company);
  }

  remove(id: string) {
    return this.companiesRepository.remove(id);
  }
}
