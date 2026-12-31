import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  FilterOperator,
  paginate,
  PaginateConfig,
  PaginateQuery,
} from 'nestjs-paginate';
import { Repository } from 'typeorm';
import { ExceptionConstants } from '../../../exceptions';
import { Inquiry, InquiryStatus } from '../entities/inquiry.entity';
import { InquiriesLandlordReadManyResponseDto } from './dto/inquiries-landlord-read-many.response.dto';

export const inquiriesLandlordPaginateConfig: PaginateConfig<Inquiry> = {
  sortableColumns: ['createdAt'],
  defaultSortBy: [['createdAt', 'DESC']],
  searchableColumns: ['senderName', 'senderEmail', 'message'],
  filterableColumns: { status: [FilterOperator.EQ] },
  defaultLimit: 20,
  maxLimit: 100,
};

@Injectable()
export class InquiriesLandlordService {
  constructor(
    @InjectRepository(Inquiry)
    private inquiryRepository: Repository<Inquiry>,
  ) {}

  async findAll(
    query: PaginateQuery,
    landlordId: string,
  ): Promise<InquiriesLandlordReadManyResponseDto> {
    const queryBuilder = this.inquiryRepository
      .createQueryBuilder('inquiry')
      .innerJoinAndSelect('inquiry.property', 'property')
      .where('property.ownerId = :landlordId', { landlordId });

    const { data, meta, links } = await paginate(
      query,
      queryBuilder,
      inquiriesLandlordPaginateConfig,
    );

    return {
      data: data.map(({ property, ...inquiry }) => ({
        ...inquiry,
        property: {
          slug: property.slug,
          title: property.title,
          city: property.city,
          isActive: property.isActive,
        },
      })),
      meta,
      links,
    };
  }

  async updateStatus(
    id: string,
    status: InquiryStatus,
    landlordId: string,
  ): Promise<void> {
    const isOwned = await this.inquiryRepository.existsBy({
      id,
      property: { owner: { id: landlordId } },
    });

    if (!isOwned) {
      throw new NotFoundException(
        ExceptionConstants.InquiriesErrors.inquiryNotFound,
      );
    }

    await this.inquiryRepository.update(id, { status });
  }
}
