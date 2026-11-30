import "server-only";
import type { z } from "zod";
import { withUser, type Tx } from "@/server/db/tx";
import { requireRecord } from "./errors";
import { parse, uuid } from "./validation";

export interface PageQuery {
  limit: number;
  cursor?: string;
}
export interface OwnedRepository<
  Row extends { id: string },
  Create,
  Patch,
  Query extends PageQuery,
> {
  list(tx: Tx, userId: string, query: Query): Promise<Row[]>;
  find(tx: Tx, userId: string, id: string, lock?: boolean): Promise<Row | undefined>;
  create(tx: Tx, userId: string, input: Create): Promise<Row | undefined>;
  update(tx: Tx, userId: string, id: string, input: Patch): Promise<Row | undefined>;
  remove(tx: Tx, userId: string, id: string): Promise<Row | undefined>;
}

// Shared validation/transaction mechanics; repositories retain explicit typed SQL.
export function createCrudService<
  Row extends { id: string },
  Create,
  Patch,
  Query extends PageQuery,
>(options: {
  repository: OwnedRepository<Row, Create, Patch, Query>;
  createSchema: z.ZodType<Create>;
  patchSchema: z.ZodType<Patch>;
  querySchema: z.ZodType<Query>;
  validate?: (record: Create | (Row & Patch)) => void;
  afterCreate?: (tx: Tx, userId: string, row: Row) => Promise<void>;
  afterUpdate?: (tx: Tx, userId: string, before: Row, after: Row) => Promise<void>;
}) {
  const repo = options.repository;
  return {
    async list(userId: string, input: unknown = {}) {
      const query = parse(options.querySchema, input);
      return withUser(userId, async (tx) => {
        const rows = await repo.list(tx, userId, query);
        const items = rows.slice(0, query.limit);
        return { items, nextCursor: rows.length > query.limit ? items.at(-1)!.id : null };
      });
    },
    async get(userId: string, id: unknown) {
      const key = parse(uuid, id);
      return withUser(userId, async (tx) => requireRecord(await repo.find(tx, userId, key)));
    },
    async create(userId: string, input: unknown) {
      const value = parse(options.createSchema, input);
      options.validate?.(value);
      return withUser(userId, async (tx) => {
        const row = requireRecord(await repo.create(tx, userId, value));
        await options.afterCreate?.(tx, userId, row);
        return row;
      });
    },
    async update(userId: string, id: unknown, input: unknown) {
      const key = parse(uuid, id);
      const value = parse(options.patchSchema, input);
      return withUser(userId, async (tx) => {
        const before = requireRecord(await repo.find(tx, userId, key, true));
        options.validate?.({ ...before, ...value });
        const after = requireRecord(await repo.update(tx, userId, key, value));
        await options.afterUpdate?.(tx, userId, before, after);
        return after;
      });
    },
    async remove(userId: string, id: unknown) {
      const key = parse(uuid, id);
      return withUser(userId, async (tx) => {
        requireRecord(await repo.remove(tx, userId, key));
        return { id: key };
      });
    },
  };
}
