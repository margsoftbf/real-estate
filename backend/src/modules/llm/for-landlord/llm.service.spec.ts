import { GoogleGenerativeAI } from '@google/generative-ai';
import { ListingType, PropertyType } from './dto/generate-description.dto';
import { LlmService } from './llm.service';

describe('LlmService', () => {
  const generateContent = jest.fn<Promise<object>, [string]>();
  const gemini = Object.assign(new GoogleGenerativeAI('test-key'), {
    getGenerativeModel: () => ({ generateContent }),
  });
  const service = new LlmService(gemini);

  const property = {
    propertyType: PropertyType.STUDIO,
    listingType: ListingType.SALE,
    rooms: 1,
    area: 30,
    location: 'Krakow',
  };
  const description = {
    title: 'Studio in Krakow',
    description: 'A compact studio.',
    tags: ['studio'],
    highlights: ['Central'],
  };

  const mockAnswer = (text: string) =>
    generateContent.mockResolvedValue({ response: { text: () => text } });

  beforeEach(() => generateContent.mockReset());

  it.each([
    ['plain JSON', JSON.stringify(description)],
    [
      'an unlabelled code block',
      `\`\`\`\n${JSON.stringify(description)}\n\`\`\``,
    ],
    [
      'a code block with text around it',
      `Here you go:\n\`\`\`json\n${JSON.stringify(description)}\n\`\`\`\nEnjoy!`,
    ],
    ['a JSON code block', `\`\`\`json\n${JSON.stringify(description)}\n\`\`\``],
  ])('parses %s', async (_format, answer) => {
    mockAnswer(answer);

    await expect(
      service.generatePropertyDescription(property),
    ).resolves.toEqual(description);
  });

  it('rejects an answer that is not JSON', async () => {
    mockAnswer('A lovely studio.');

    await expect(service.generatePropertyDescription(property)).rejects.toThrow(
      'valid JSON',
    );
  });

  it('sends only the details that were provided', async () => {
    mockAnswer(JSON.stringify(description));

    await service.generatePropertyDescription({ ...property, price: 900 });

    const [[prompt]] = generateContent.mock.calls;
    expect(prompt).toContain('Location: Krakow\nPrice: 900 USD');
    expect(prompt).not.toContain('Additional');
  });

  it('passes a provider failure to the caller', async () => {
    generateContent.mockRejectedValue(new Error('quota exceeded'));

    await expect(service.generatePropertyDescription(property)).rejects.toThrow(
      'quota exceeded',
    );
  });

  it.each(['null', '{}', '{"title":"Studio"}', '{"title":1,"description":""}'])(
    'rejects an incomplete answer: %s',
    async (answer) => {
      mockAnswer(answer);

      await expect(
        service.generatePropertyDescription(property),
      ).rejects.toThrow('incomplete description');
    },
  );
});
