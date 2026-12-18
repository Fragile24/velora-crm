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
  const encoded = encodeURIComponent(name).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.DOCUMENTS_READ)
  findAll(
    @Query() query: Record<string, string | string[] | undefined>,
    @CurrentActor() actor: ActiveActor,
  ) {
    return this.documentsService.findAll(query, actor);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.DOCUMENTS_CREATE)
  @UseInterceptors(
    FileInterceptor('file', {
      defParamCharset: 'utf8',
      limits: {
        fileSize: MAX_DOCUMENT_BYTES,
        files: 1,
        fields: 5,
        fieldNameSize: 100,
        fieldSize: 1024,
        parts: 10,
      },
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
  @Header('Content-Security-Policy', "default-src 'none'; sandbox")
  async download(
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
    @CurrentActor() actor: ActiveActor,
  ) {
    const document = await this.documentsService.download(id, actor);
    const buffer = Buffer.from(document.data);
    res.setHeader('Content-Type', document.mimeType);
    res.setHeader('Content-Length', String(buffer.byteLength));
    res.setHeader('Content-Disposition', contentDisposition(document.name));
    return new StreamableFile(buffer);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.DOCUMENTS_DELETE)
  remove(@Param('id') id: string, @CurrentActor() actor: ActiveActor) {
    return this.documentsService.remove(id, actor);
  }
}
