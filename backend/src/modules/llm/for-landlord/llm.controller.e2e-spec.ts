import {
  ExecutionContext,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import * as request from 'supertest';
import { createMockUser } from '../../../../test/test-helpers';
import { throttlerConfig } from '../../../config/throttler.config';
import { validationConfig } from '../../../config/validation.config';
import { JwtAuthGuard } from '../../auth/jwt/jwt-auth.guard';
import { User, UserRole } from '../../users/entities/user.entity';
import {
  GenerateDescriptionDto,
  ListingType,
  PropertyType,
} from './dto/generate-description.dto';
import { LlmController } from './llm.controller';
import { LlmService } from './llm.service';

describe('POST /llm/properties/generate-description', () => {
  let app: INestApplication;
  let role: UserRole;
  const generatePropertyDescription = jest.fn();

  const property: GenerateDescriptionDto = {
    propertyType: PropertyType.APARTMENT,
    listingType: ListingType.RENT,
    rooms: 2,
    area: 75,
    location: 'Warsaw, Poland',
  };
  const description = {
    title: 'Sunny apartment',
    description: 'Two rooms in the city centre.',
    tags: ['sunny'],
    highlights: ['City centre'],
  };

  const generate = (body: object) =>
    request(app.getHttpServer())
      .post('/llm/properties/generate-description')
      .send(body);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot(throttlerConfig)],
      controllers: [LlmController],
      providers: [
        { provide: LlmService, useValue: { generatePropertyDescription } },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          context.switchToHttp().getRequest<{ user: User }>().user =
            createMockUser({ role });
          return true;
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe(validationConfig));
    await app.listen(0, '127.0.0.1');
  });

  beforeEach(() => {
    generatePropertyDescription.mockReset().mockResolvedValue(description);
  });

  afterAll(() => app.close());

  it.each([UserRole.LANDLORD, UserRole.ADMIN])(
    'returns the generated description to a %s',
    async (allowedRole) => {
      role = allowedRole;

      const response = await generate(property).expect(200);

      expect(response.body).toEqual({ success: true, data: description });
      expect(generatePropertyDescription).toHaveBeenCalledWith(property);
    },
  );

  it('rejects a tenant without calling the AI service', async () => {
    role = UserRole.TENANT;

    await generate(property).expect(403);

    expect(generatePropertyDescription).not.toHaveBeenCalled();
  });

  it.each([
    { propertyType: 'castle' },
    { listingType: 'lease' },
    { rooms: 'two' },
    { rooms: 0 },
    { additionalInfo: 'a'.repeat(2001) },
    { location: undefined },
  ])('rejects invalid data %p', async (invalidField) => {
    role = UserRole.LANDLORD;

    await generate({ ...property, ...invalidField }).expect(400);

    expect(generatePropertyDescription).not.toHaveBeenCalled();
  });

  it('reports a failure without leaking the provider error', async () => {
    role = UserRole.LANDLORD;
    generatePropertyDescription.mockRejectedValue(new Error('API key invalid'));

    const { text } = await generate(property).expect(502);

    expect(text).toContain('Failed to generate a property description');
    expect(text).not.toContain('API key invalid');
  });
});
