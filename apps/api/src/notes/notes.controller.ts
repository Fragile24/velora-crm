import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import { CurrentActor } from '../rbac/current-actor.decorator.js';
import { PERMISSIONS } from '../rbac/permissions.constants.js';
import { RequirePermissions } from '../rbac/require-permissions.decorator.js';
import type { CreateNoteDto, UpdateNoteDto } from './dto/create-note.dto.js';
import { NotesService } from './notes.service.js';

@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.NOTES_READ)
  findAll(
    @Query() query: Record<string, string | string[] | undefined>,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.notesService.findAll(query, actor);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.NOTES_CREATE)
  create(@Body() body: CreateNoteDto, @CurrentActor() actor: ActiveActor) {
    return this.notesService.create(body, actor);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.NOTES_UPDATE)
  update(
    @Param('id') id: string,
    @Body() body: UpdateNoteDto,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.notesService.update(id, body, actor);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.NOTES_DELETE)
  remove(@Param('id') id: string, @CurrentActor() actor: ActiveActor) {
    return this.notesService.remove(id, actor);
  }
}
