import { Module } from '@nestjs/common';
import { ActivitiesRepository } from './activities.repository.js';
import { ActivitiesService } from './activities.service.js';
import { CallsController } from './calls.controller.js';
import { MeetingsController } from './meetings.controller.js';
import { TasksController } from './tasks.controller.js';

@Module({
  controllers: [TasksController, MeetingsController, CallsController],
  providers: [ActivitiesRepository, ActivitiesService],
})
export class ActivitiesModule {}
