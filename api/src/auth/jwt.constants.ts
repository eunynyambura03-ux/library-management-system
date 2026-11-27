import * as crypto from 'crypto';

let ephemeralSecret: string | null = null;

/**
 * Reads JWT_SECRET from environment or generates a cryptographically random
 * in-memory fallback for local development so no secret is ever hardcoded.
 */
export function getJwtSecret(): string {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0) {
    return process.env.JWT_SECRET.trim();
  }
  if (!ephemeralSecret) {
    ephemeralSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralSecret;
}
