import { IsEnum } from 'class-validator';

export enum VoteChoice {
  YES = 'YES',
  NO = 'NO',
}

export class VoteProposalDto {
  @IsEnum(VoteChoice)
  choice: VoteChoice;
}