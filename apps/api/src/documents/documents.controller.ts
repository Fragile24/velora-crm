import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import type { ActiveActor } from '../tenancy/tenant-context.service.js';
import { CurrentActor } from '../rbac/current-actor.decorator.js';
import { PERMISSIONS } from '../rbac/permissions.constants.js';
import { RequirePermissions } from '../rbac/require-permissions.decorator.js';
import { MAX_DOCUMENT_BYTES } from './documents.constants.js';
import { DocumentsService } from './documents.service.js';
import type { UploadDocumentDto } from './dto/upload-document.dto.js';

function contentDisposition(name: string): string {
  const ascii = name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.DOCUMENTS_READ)
  findAll(@Query() query: Record<string, string | string[] | undefined>) {
    return this.documentsService.findAll(query);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.DOCUMENTS_CREATE)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_DOCUMENT_BYTES },
    }),
  )
  upload(
    @Body() body: UploadDocumentDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.documentsService.upload(body, file, actor);
  }

  @Get(':id/download')
  @RequirePermissions(PERMISSIONS.DOCUMENTS_READ)
  @Header('Cache-Control', 'no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async download(
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const document = await this.documentsService.download(id);
    res.setHeader('Content-Type', document.mimeType);
    res.setHeader('Content-Length', String(document.sizeBytes));
    res.setHeader('Content-Disposition', contentDisposition(document.name));
    return new StreamableFile(Buffer.from(document.data));
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.DOCUMENTS_DELETE)
  remove(@Param('id') id: string) {
    return this.documentsService.remove(id);
  }
}
