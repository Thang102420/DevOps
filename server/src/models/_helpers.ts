import { v4 as uuidv4 } from 'uuid';
export const newId = (): string => uuidv4();
export function plain<T = any>(doc: any): T {
  if (!doc) return doc;
  const value = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return { ...value, id: value.id || String(value._id) } as T;
}
export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
