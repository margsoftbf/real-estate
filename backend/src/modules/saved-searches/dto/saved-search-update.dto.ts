import { IsBoolean } from 'class-validator';

export class SavedSearchUpdateDto {
  @IsBoolean()
  alertsEnabled: boolean;
}
