import { ValidationPipeOptions } from '@nestjs/common';

// Single source of truth for request validation, shared by main.ts and tests.
export const validationPipeOptions: ValidationPipeOptions = {
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
};
