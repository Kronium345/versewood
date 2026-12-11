import { z } from 'zod';

// Mirrors api-versewood's account contract (src/contracts/v1.ts): optional parent accounts.

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const accountProgressSchema = z.object({
  storyId: slug,
  contentVersion: z.number().int().positive(),
  sceneId: z.string().min(1),
  completed: z.boolean(),
  updatedAt: z.iso.datetime(),
});

export const accountBookmarkSchema = z.object({ storyId: slug, createdAt: z.iso.datetime() });

export const accountLibrarySchema = z.object({
  progress: z.array(accountProgressSchema),
  bookmarks: z.array(accountBookmarkSchema),
});

export const saveProgressResultSchema = z.object({ saved: z.boolean() });

export type AccountProgress = z.infer<typeof accountProgressSchema>;
export type AccountLibrary = z.infer<typeof accountLibrarySchema>;
