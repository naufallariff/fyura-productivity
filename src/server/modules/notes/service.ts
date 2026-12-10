import "server-only";
import { z } from "zod";
import { withUser } from "@/server/db/tx";
import { DomainError, requireRecord } from "@/server/core/errors";
import { color, uuid } from "@/server/core/validation";
import type { NoteCategory, NoteItem } from "@/shared/notes/model";
import * as repository from "./repository";

const createCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    color: color.default("#06d6c6"),
    position: z.number().int().min(0).max(500).default(0),
  })
  .strict();

const createNoteSchema = z
  .object({
    title: z.string().max(240).default(""),
    content: z.string().max(50000).default(""),
    categoryId: uuid.nullable().default(null),
    pinned: z.boolean().default(false),
  })
  .strict();

const updateNoteSchema = z
  .object({
    title: z.string().max(240).optional(),
    content: z.string().max(50000).optional(),
    categoryId: uuid.nullable().optional(),
    pinned: z.boolean().optional(),
    archived: z.boolean().optional(),
  })
  .strict();

function serializeCategory(row: Awaited<ReturnType<typeof repository.listNoteCategories>>[number]): NoteCategory {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    position: row.position,
  };
}

function serializeNote(row: Awaited<ReturnType<typeof repository.listNotes>>[number]): NoteItem {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    categoryId: row.categoryId ?? null,
    pinned: row.pinned,
    archivedAt: row.archivedAt ? row.archivedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getNotesBootstrap(userId: string) {
  return withUser(userId, async (tx) => {
    const [cats, items] = await Promise.all([
      repository.listNoteCategories(tx, userId),
      repository.listNotes(tx, userId),
    ]);
    return {
      categories: cats.map(serializeCategory),
      notes: items.map(serializeNote),
    };
  });
}

export async function createNoteCategoryForUser(userId: string, body: unknown) {
  const parsed = createCategorySchema.safeParse(body);
  if (!parsed.success) {
    throw new DomainError("VALIDATION_FAILED", "Category name and valid hex color are required.");
  }
  const row = await withUser(userId, (tx) =>
    repository.createNoteCategory(tx, userId, parsed.data),
  );
  return serializeCategory(row);
}

export async function deleteNoteCategoryForUser(userId: string, id: string) {
  if (!uuid.safeParse(id).success) throw new DomainError("VALIDATION_FAILED", "Invalid category ID");
  const deleted = await withUser(userId, (tx) => repository.removeNoteCategory(tx, userId, id));
  const record = requireRecord(deleted);
  return { id: record.id };
}

export async function createNoteForUser(userId: string, body: unknown) {
  const parsed = createNoteSchema.safeParse(body);
  if (!parsed.success) {
    throw new DomainError("VALIDATION_FAILED", "Invalid note payload.");
  }
  const row = await withUser(userId, (tx) => repository.createNote(tx, userId, parsed.data));
  return serializeNote(row);
}

export async function updateNoteForUser(userId: string, id: string, body: unknown) {
  if (!uuid.safeParse(id).success) throw new DomainError("VALIDATION_FAILED", "Invalid note ID");
  const parsed = updateNoteSchema.safeParse(body);
  if (!parsed.success) {
    throw new DomainError("VALIDATION_FAILED", "Invalid note update payload.");
  }
  const { archived, ...rest } = parsed.data;
  const patch = {
    ...rest,
    ...(archived !== undefined ? { archivedAt: archived ? new Date() : null } : {}),
  };
  const row = await withUser(userId, (tx) => repository.updateNote(tx, userId, id, patch));
  return serializeNote(requireRecord(row));
}

export async function deleteNoteForUser(userId: string, id: string) {
  if (!uuid.safeParse(id).success) throw new DomainError("VALIDATION_FAILED", "Invalid note ID");
  const deleted = await withUser(userId, (tx) => repository.removeNote(tx, userId, id));
  const record = requireRecord(deleted);
  return { id: record.id };
}
