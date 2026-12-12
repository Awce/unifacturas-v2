import {
  Body,
  Controller,
  Get,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { FiscalConfigService } from './fiscal-config.service';
import { UploadCsdDto } from './dto/upload-csd.dto';

@Controller('fiscal-config')
@UseGuards(JwtAuthGuard)
export class FiscalConfigController {
  constructor(private readonly fiscalConfigService: FiscalConfigService) {}

  @Get()
  getConfig(@CurrentUser() user: JwtPayload) {
    return this.fiscalConfigService.getConfig(user.companyId);
  }

  @Post('csd')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'cer', maxCount: 1 },
        { name: 'key', maxCount: 1 },
      ],
      { storage: memoryStorage() },
    ),
  )
  uploadCsd(
    @CurrentUser() user: JwtPayload,
    @UploadedFiles()
    files: { cer?: Express.Multer.File[]; key?: Express.Multer.File[] },
    @Body() dto: UploadCsdDto,
  ) {
    const cerFile = files?.cer?.[0];
    const keyFile = files?.key?.[0];

    if (!cerFile) {
      throw new BadRequestException('Se requiere el archivo .cer');
    }
    if (!keyFile) {
      throw new BadRequestException('Se requiere el archivo .key');
    }

    return this.fiscalConfigService.uploadCsd(
      user.companyId,
      cerFile.buffer,
      keyFile.buffer,
      dto.password,
    );
  }
}
