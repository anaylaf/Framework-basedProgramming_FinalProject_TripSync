import {
  IsDateString,
  IsNotEmpty,
} from 'class-validator';

export class ImplementProposalDto {
  @IsDateString()
  @IsNotEmpty()
  startAt: string;

  @IsDateString()
  @IsNotEmpty()
  endAt: string;
}
