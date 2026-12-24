export const FLOOR_DB = -50;
const CEILING_DB = -5;

export function normalizeDb(db: number) {
  const level = (db - FLOOR_DB) / (CEILING_DB - FLOOR_DB);
  return Math.min(1, Math.max(0, level));
}
