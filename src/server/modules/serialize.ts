import "server-only";

type IsoSerialized<T> = {
  [K in keyof T]: T[K] extends Date
    ? string
    : T[K] extends Date | null
      ? string | null
      : T[K];
};

/** Converts Date fields on database rows into ISO strings matching HTTP JSON payloads. */
export function serializeRecord<T extends Record<string, unknown>>(row: T): IsoSerialized<T> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    out[key] = value instanceof Date ? value.toISOString() : value;
  }
  return out as IsoSerialized<T>;
}

export function serializeList<T extends Record<string, unknown>>(rows: T[]): IsoSerialized<T>[] {
  return rows.map(serializeRecord);
}
