import { ApplicationStatus } from './entities/application.entity';

export class ApplicationCreatedDto {
  slug: string;
  status: ApplicationStatus;
}
