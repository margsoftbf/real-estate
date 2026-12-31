import { Injectable } from '@nestjs/common';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { MODEL } from '../const/llm-parameters';
import {
  PROPERTY_DESCRIPTION_FORMAT,
  PROPERTY_DESCRIPTION_INSTRUCTION,
} from '../const/prompts';
import {
  GenerateDescriptionDto,
  PropertyDescriptionResponse,
} from './dto/generate-description.dto';

const JSON_CODE_BLOCK = /```(?:json)?\s*([\s\S]*?)```/;

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const isPropertyDescription = (
  value: unknown,
): value is PropertyDescriptionResponse =>
  typeof value === 'object' &&
  value !== null &&
  'title' in value &&
  typeof value.title === 'string' &&
  'description' in value &&
  typeof value.description === 'string' &&
  'tags' in value &&
  isStringArray(value.tags) &&
  'highlights' in value &&
  isStringArray(value.highlights);

@Injectable()
export class LlmService {
  constructor(private readonly gemini: GoogleGenerativeAI) {}

  async generatePropertyDescription(
    propertyData: GenerateDescriptionDto,
  ): Promise<PropertyDescriptionResponse> {
    const model = this.gemini.getGenerativeModel({ model: MODEL });
    const result = await model.generateContent(this.buildPrompt(propertyData));

    return this.parseDescription(result.response.text());
  }

  private buildPrompt(propertyData: GenerateDescriptionDto): string {
    return [
      PROPERTY_DESCRIPTION_INSTRUCTION,
      `Property Data:\n${this.formatPropertyData(propertyData)}`,
      PROPERTY_DESCRIPTION_FORMAT,
    ].join('\n\n');
  }

  private formatPropertyData(data: GenerateDescriptionDto): string {
    const lines = [
      `Property type: ${data.propertyType}`,
      `Listing type: ${data.listingType}`,
      `Number of rooms: ${data.rooms}`,
      `Area: ${data.area} m²`,
      `Location: ${data.location}`,
      data.price && `Price: ${data.price} USD`,
      data.features && `Additional features: ${data.features}`,
      data.additionalInfo && `Additional information: ${data.additionalInfo}`,
    ];

    return lines.filter(Boolean).join('\n');
  }

  private parseDescription(responseText: string): PropertyDescriptionResponse {
    const json = responseText.match(JSON_CODE_BLOCK)?.[1] ?? responseText;
    let description: unknown;

    try {
      description = JSON.parse(json);
    } catch (error) {
      throw new Error('Gemini did not return valid JSON', { cause: error });
    }

    if (!isPropertyDescription(description)) {
      throw new Error('Gemini returned an incomplete description');
    }

    return description;
  }
}
