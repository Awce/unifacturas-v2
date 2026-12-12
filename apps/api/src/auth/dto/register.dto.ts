import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  password: string;

  @IsString()
  @MinLength(2)
  fullName: string;

  @IsString()
  @MinLength(2)
  companyName: string;

  @IsString()
  @MinLength(2)
  legalName: string;

  /**
   * RFC mexicano: personas morales 12 chars, físicas 13.
   * Regex simple: letras+números, 12-13 caracteres.
   */
  @IsString()
  @Matches(/^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$/, {
    message: 'taxId debe ser un RFC válido (mayúsculas, sin espacios)',
  })
  taxId: string;

  @IsString()
  taxRegime: string;

  @IsString()
  @Matches(/^\d{5}$/, { message: 'postalCode debe ser un código postal de 5 dígitos' })
  postalCode: string;
}
