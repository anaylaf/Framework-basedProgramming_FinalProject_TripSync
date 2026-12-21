import {
  IsEmail,
  IsNotEmpty,
  IsString,
} from 'class-validator';

export class CreateInvitationDto {
  @IsString()
  @IsNotEmpty()
  tripId: string;

  @IsEmail()
  email: string;
}