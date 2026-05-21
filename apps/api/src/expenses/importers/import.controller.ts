import {
  Controller, Post, Param, Body, Req,
  HttpCode, UseInterceptors, UploadedFile,
  ParseFilePipe, MaxFileSizeValidator, FileTypeValidator,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { IsArray, ValidateNested, IsNumber, IsString, IsEnum, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { Request } from 'express';
import { QueryRunner } from 'typeorm';
import { ImportService, ImportPreviewItem, ImportSource } from './import.service';
import { RlsInterceptor } from '../../common/interceptors/rls.interceptor';
import { CurrentUser } from '../../common/decorators/user.decorator';

class SaveImportItemDto implements ImportPreviewItem {
  @IsNumber() day: number;
  @IsNumber() month: number;
  @IsNumber() year: number;
  @IsString() description: string;
  @IsNumber() amount: number;
  @IsString() paymentMethod: 'pix' | 'credit_card' | 'debit_card' | 'cash' | 'bank_transfer';
  @IsString() suggestedCategory: ImportPreviewItem['suggestedCategory'];
  @IsOptional() @IsString() externalHash?: string;
  @IsOptional() @IsString() userId?: string;
}

class SaveImportDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaveImportItemDto)
  items: SaveImportItemDto[];

  @IsOptional() @IsString() userId?: string;
}

const VALID_SOURCES: ImportSource[] = ['nubank', 'ofx', 'c6'];

@ApiTags('expenses/import')
@ApiBearerAuth()
@Controller('expenses/import')
@UseInterceptors(RlsInterceptor)
export class ImportController {
  constructor(private importService: ImportService) {}

  /**
   * Upload e preview de extrato bancário.
   * Retorna as transações parseadas com categoria sugerida.
   * O usuário revisa no frontend antes de confirmar.
   */
  @Post(':source/preview')
  @HttpCode(200)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        refYear: { type: 'number' },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  async preview(
    @Param('source') source: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 })],
        fileIsRequired: true,
      }),
    )
    file: Express.Multer.File,
    @Body('refYear') refYear?: string,
  ) {
    if (!VALID_SOURCES.includes(source as ImportSource)) {
      throw new BadRequestException(
        `Fonte inválida. Use: ${VALID_SOURCES.join(', ')}`,
      );
    }

    return this.importService.preview(
      source as ImportSource,
      file.buffer,
      refYear ? parseInt(refYear) : undefined,
    );
  }

  /**
   * Salva as transações selecionadas pelo usuário como despesas.
   */
  @Post('save')
  @HttpCode(201)
  async save(
    @Body() dto: SaveImportDto,
    @CurrentUser('userId') requestUserId: string,
    @CurrentUser('tenantId') tenantId: string,
    @Req() req: Request & { queryRunner: QueryRunner },
  ) {
    const userId = dto.userId ?? requestUserId;
    return this.importService.save(dto.items, userId, tenantId, req.queryRunner);
  }
}
