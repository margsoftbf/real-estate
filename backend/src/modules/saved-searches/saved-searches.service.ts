import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExceptionConstants } from '../../exceptions';
import { SavedSearchCreateDto } from './dto/saved-search-create.dto';
import { SavedSearchUpdateDto } from './dto/saved-search-update.dto';
import { SavedSearchResponseDto } from './dto/saved-search.response.dto';
import { SavedSearch } from './entities/saved-search.entity';

const MAX_SAVED_SEARCHES = 20;

@Injectable()
export class SavedSearchesService {
  constructor(
    @InjectRepository(SavedSearch)
    private savedSearchRepository: Repository<SavedSearch>,
  ) {}

  findAll(userId: string): Promise<SavedSearchResponseDto[]> {
    return this.savedSearchRepository.find({
      where: { userId },
      select: {
        id: true,
        name: true,
        page: true,
        queryString: true,
        alertsEnabled: true,
        createdAt: true,
      },
      order: { createdAt: 'DESC' },
    });
  }

  async create(search: SavedSearchCreateDto, userId: string): Promise<void> {
    const count = await this.savedSearchRepository.countBy({ userId });

    if (count >= MAX_SAVED_SEARCHES) {
      throw new ConflictException(
        ExceptionConstants.SavedSearchesErrors.limitReached,
      );
    }

    await this.savedSearchRepository.insert({ ...search, userId });
  }

  async update(
    id: string,
    { alertsEnabled }: SavedSearchUpdateDto,
    userId: string,
  ): Promise<void> {
    const { affected } = await this.savedSearchRepository.update(
      { id, userId },
      { alertsEnabled, checkedAt: new Date() },
    );

    if (!affected) {
      throw new NotFoundException(
        ExceptionConstants.SavedSearchesErrors.notFound,
      );
    }
  }

  async remove(id: string, userId: string): Promise<void> {
    await this.savedSearchRepository.delete({ id, userId });
  }
}
