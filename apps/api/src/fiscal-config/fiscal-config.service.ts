import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EncryptionService } from '../common/crypto/encryption.service';
import { processCsd } from './csd.util';

@Injectable()
export class FiscalConfigService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: EncryptionService,
  ) {}

  /**
   * Returns public fiscal config — never exposes encrypted CSD fields.
   */
  async getConfig(companyId: string) {
    const config = await this.prisma.fiscalConfig.findUnique({
      where: { companyId },
    });

    if (!config) {
      throw new NotFoundException('Configuración fiscal no encontrada');
    }

    return {
      hasCsd: !!config.csdSerialNumber,
      csdSerialNumber: config.csdSerialNumber,
      csdValidUntil: config.csdValidUntil,
      mode: config.mode,
      timbresBalance: config.timbresBalance,
      primaryColor: config.primaryColor,
      logoUrl: config.logoUrl,
      headerText: config.headerText,
    };
  }

  /**
   * Processes and stores an uploaded CSD (memory-only, never touches disk).
   */
  async uploadCsd(
    companyId: string,
    cerBuffer: Buffer,
    keyBuffer: Buffer,
    password: string,
  ) {
    const { cerPem, keyPem, serialNumber, validUntil } = processCsd(
      cerBuffer,
      keyBuffer,
      password,
    );

    const cerPemEncrypted = this.encryption.encrypt(cerPem);
    const keyPemEncrypted = this.encryption.encrypt(keyPem);
    const csdPasswordEncrypted = this.encryption.encrypt(password);

    await this.prisma.fiscalConfig.update({
      where: { companyId },
      data: {
        cerPemEncrypted,
        keyPemEncrypted,
        csdPasswordEncrypted,
        csdSerialNumber: serialNumber,
        csdValidUntil: validUntil,
      },
    });

    return {
      hasCsd: true,
      csdSerialNumber: serialNumber,
      csdValidUntil: validUntil,
    };
  }
}
