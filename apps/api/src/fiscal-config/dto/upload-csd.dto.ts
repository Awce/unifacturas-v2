import { IsString, MinLength } from 'class-validator';

export class UploadCsdDto {
  @IsString()
  @MinLength(1)
  password: string;
}
