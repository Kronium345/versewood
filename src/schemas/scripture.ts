import { z } from 'zod';

import { remoteUrl } from './url';

const isoUtc = z.iso.datetime();

export const translationSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  copyright: z.string().min(1),
  audioAvailable: z.boolean(),
});

export const translationListSchema = z.object({ items: z.array(translationSchema) });

/** Verbatim Scripture: attribution is required and verse order is kept as received. */
export const scripturePassageSchema = z.object({
  translation: z.string().min(1),
  passageId: z.string().min(1),
  reference: z.string().min(1),
  copyright: z.string().min(1),
  attributionUrl: remoteUrl,
  verses: z.array(z.object({ id: z.string().min(1), text: z.string().min(1) })).min(1),
  cacheExpiresAt: isoUtc.nullable(),
});

export const scriptureAudioSchema = z.object({
  translation: z.string().min(1),
  chapterId: z.string().min(1),
  resourceUrl: remoteUrl,
  expiresAt: isoUtc.nullable(),
  timecodes: z.array(z.object({ verseId: z.string().min(1), startMs: z.number().int().min(0), endMs: z.number().int().min(0) })),
  copyright: z.string().min(1),
  downloadAllowed: z.boolean(),
});

export const healthSchema = z.object({ status: z.literal('ok') });

export type Translation = z.infer<typeof translationSchema>;
export type ScripturePassage = z.infer<typeof scripturePassageSchema>;
export type ScriptureAudio = z.infer<typeof scriptureAudioSchema>;
