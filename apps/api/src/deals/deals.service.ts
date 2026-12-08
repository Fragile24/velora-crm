import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DealsRepository } from './deals.repository.js';
import type { CreateDealDto } from './dto/create-deal.dto.js';
import { type DealResponseDto, toDealResponse } from './dto/deal-response.dto.js';
import type { UpdateDealDto } from './dto/update-deal.dto.js';

@Injectable()
export class DealsService {
  constructor(private readonly dealsRepository: DealsRepository) {}

  async findAll(): Promise<DealResponseDto[]> {
    const deals = await this.dealsRepository.findAll();
    return deals.map(toDealResponse);
  }

  async findOne(id: string): Promise<DealResponseDto> {
    const deal = await this.dealsRepository.findById(id);
    if (!deal) {
      throw new NotFoundException('Deal not found');
    }
    return toDealResponse(deal);
  }

  async create(input: CreateDealDto): Promise<DealResponseDto> {
    const title = input.title?.trim();
    if (!title) {
      throw new BadRequestException('Deal title is required');
    }

    const deal = await this.dealsRepository.create({
      ...input,
      title,
      currency: input.currency?.trim().toUpperCase(),
    });
    return toDealResponse(deal);
  }

  async update(id: string, input: UpdateDealDto): Promise<DealResponseDto> {
    const deal = await this.dealsRepository.update(id, {
      ...input,
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.currency !== undefined
        ? { currency: input.currency.trim().toUpperCase() }
        : {}),
    });
    return toDealResponse(deal);
  }

  remove(id: string) {
    return this.dealsRepository.remove(id);
  }
}
