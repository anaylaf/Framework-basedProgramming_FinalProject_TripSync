import {
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateProposalDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  location: string;

  @IsString()
  @IsNotEmpty()
  description: string;
}