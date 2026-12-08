import { BadRequestException, Injectable } from '@nestjs/common';
import { ActivitiesRepository } from './activities.repository.js';
import {
  type ActivityResponseDto,
  toActivityResponse,
} from './dto/activity-response.dto.js';
import type { CreateActivityDto } from './dto/create-activity.dto.js';
import type { UpdateActivityDto } from './dto/update-activity.dto.js';

@Injectable()
export class ActivitiesService {
  constructor(private readonly activitiesRepository: ActivitiesRepository) {}

  async findAll(): Promise<ActivityResponseDto[]> {
    const activities = await this.activitiesRepository.findAll();
    return activities.map(toActivityResponse);
  }

  async create(input: CreateActivityDto): Promise<ActivityResponseDto> {
    const subject = input.subject?.trim();
    if (!subject) {
      throw new BadRequestException('Activity subject is required');
    }

    const activity = await this.activitiesRepository.create({
      ...input,
      subject,
      body: input.body?.trim(),
    });
    return toActivityResponse(activity);
  }

  async update(
    id: string,
    input: UpdateActivityDto,
  ): Promise<ActivityResponseDto> {
    const activity = await this.activitiesRepository.update(id, {
      ...input,
      ...(input.subject !== undefined ? { subject: input.subject.trim() } : {}),
      ...(input.body !== undefined
        ? { body: input.body ? input.body.trim() : null }
        : {}),
    });
    return toActivityResponse(activity);
  }

  remove(id: string) {
    return this.activitiesRepository.remove(id);
  }
}
