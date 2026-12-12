import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import type { RegisterDto } from './dto/register.dto';
import type { LoginDto } from './dto/login.dto';
import type { JwtPayload } from './interfaces/jwt-payload.interface';

const BCRYPT_ROUNDS = 12;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('El correo ya está registrado');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    const { user, company } = await this.prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: dto.email,
          passwordHash,
          fullName: dto.fullName,
        },
      });

      const newCompany = await tx.company.create({
        data: {
          name: dto.companyName,
          legalName: dto.legalName,
          taxId: dto.taxId,
          taxRegime: dto.taxRegime,
          postalCode: dto.postalCode,
        },
      });

      await tx.userCompany.create({
        data: {
          userId: newUser.id,
          companyId: newCompany.id,
          role: 'OWNER',
        },
      });

      await tx.fiscalConfig.create({
        data: {
          companyId: newCompany.id,
          mode: 'SANDBOX',
        },
      });

      await tx.documentSeries.create({
        data: {
          companyId: newCompany.id,
          name: 'Serie A - Ingresos',
          series: 'A',
          invoiceType: 'I',
          nextFolio: 1,
          isDefault: true,
        },
      });

      return { user: newUser, company: newCompany };
    });

    const accessToken = this.signToken({
      sub: user.id,
      email: user.email,
      companyId: company.id,
      role: 'OWNER',
    });

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
      },
      company: {
        id: company.id,
        name: company.name,
        legalName: company.legalName,
        taxId: company.taxId,
      },
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: {
        companies: {
          where: { active: true },
          include: { company: true },
        },
      },
    });

    if (!user || !user.active) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatch) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // Record last login (non-blocking)
    void this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const primaryCompany = user.companies[0];
    const companyId = primaryCompany?.companyId ?? '';
    const role = primaryCompany?.role ?? 'CASHIER';

    const accessToken = this.signToken({
      sub: user.id,
      email: user.email,
      companyId,
      role,
    });

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
      },
      companies: user.companies.map((uc) => ({
        id: uc.company.id,
        name: uc.company.name,
        legalName: uc.company.legalName,
        taxId: uc.company.taxId,
        role: uc.role,
      })),
    };
  }

  async me(userId: string, companyId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        companies: {
          where: { companyId },
          include: { company: true },
        },
      },
    });

    const uc = user.companies[0];
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      activeCompany: uc
        ? {
            id: uc.company.id,
            name: uc.company.name,
            legalName: uc.company.legalName,
            taxId: uc.company.taxId,
            role: uc.role,
          }
        : null,
    };
  }

  private signToken(payload: JwtPayload): string {
    return this.jwt.sign(payload);
  }
}
