import { IsEnum } from 'class-validator';

export enum ProposalStatus {
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
}

export class DecideProposalDto {
  @IsEnum(ProposalStatus)
  status: ProposalStatus;
}