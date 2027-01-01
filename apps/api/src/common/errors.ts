import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';

export function isPrismaError(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

/** A refusal the web app can show against the field that caused it. */
export function invalidField(field: string, message: string): BadRequestException {
  return new BadRequestException({ message, fields: { [field]: message } });
}

export function takenField(field: string, message: string): ConflictException {
  return new ConflictException({ message, fields: { [field]: message } });
}
