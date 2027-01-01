import { Throttle } from '@nestjs/throttler';

const MINUTE = 60_000;

/** Requests one address may make per minute. */
export const API_LIMIT = { ttl: MINUTE, limit: 600 };

/** A much lower limit for routes where a password or setup code can be guessed. */
export const GuessingLimit = () => Throttle({ default: { ttl: MINUTE, limit: 10 } });
