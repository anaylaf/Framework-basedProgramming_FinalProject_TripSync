import {
  IsNotEmpty,
  IsString,
} from 'class-validator';

export class RespondInvitationDto {
  @IsString()
  @IsNotEmpty()
  token: string;
}