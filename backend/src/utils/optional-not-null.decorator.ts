import { ValidateIf } from 'class-validator';

export const OptionalNotNull = (): PropertyDecorator =>
  ValidateIf((_object, value: unknown) => value !== undefined);
