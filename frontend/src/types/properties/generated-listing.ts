import { GeneratedDescription } from '@/lib/llm/api';

export interface GeneratedListing extends Partial<GeneratedDescription> {
  price?: number;
}
