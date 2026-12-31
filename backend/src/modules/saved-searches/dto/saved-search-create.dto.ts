import {
  IsEnum,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { SearchPage } from '../entities/saved-search.entity';

const QUERY_STRING_PATTERN = /^[\w%=&.*+-]+$/;

export class SavedSearchCreateDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsEnum(SearchPage)
  page: SearchPage;

  @Matches(QUERY_STRING_PATTERN)
  @MaxLength(1000)
  queryString: string;
}
