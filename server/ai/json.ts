import { createHash } from 'node:crypto';

export const fingerprint = (value: unknown): string => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 12);

export type Fields = Record<string, unknown>;

export function parseObject(content: string | null): Fields | null {
  if (content === null) return null;
  try {
    const value: unknown = JSON.parse(content);
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Fields) : null;
  } catch {
    return null;
  }
}

export const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

/** A strict JSON schema object: every property required, no others. */
export const object = (properties: Record<string, object>) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
