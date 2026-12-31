export enum InquiryStatus {
  NEW = 'new',
  ANSWERED = 'answered',
  CLOSED = 'closed',
}

export interface InquiryCreateDto {
  propertySlug: string;
  senderName: string;
  senderEmail: string;
  message: string;
}

export interface LandlordInquiryDto {
  id: string;
  senderName: string;
  senderEmail: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
  property: {
    slug: string;
    title: string | null;
    city: string;
    isActive: boolean;
  };
}

export interface InquiriesQuery {
  page: number;
  limit: number;
  status?: InquiryStatus;
}
