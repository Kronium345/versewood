import { z } from 'zod';

import { remoteUrl } from './url';

// Mirrors AGENTS.md "Shared API contract (v1)". Change both (and api-versewood) together.

const id = z.string().min(1);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Story ids are lowercase slugs');
const passageId = z.string().regex(/^[1-4A-Z]{3}\.\d+\.\d+(?:-[1-4A-Z]{3}\.\d+\.\d+)?$/, 'USFM-style passage id');

export const modeSchema = z.enum(['discover', 'explore', 'reflect']);

export const assetSchema = z.object({
  id,
  kind: z.enum(['image', 'lottie', 'rive', 'audio']),
  url: remoteUrl,
  sha256: z.string().regex(/^[a-f0-9]{64}$/, 'sha256 hex digest'),
  bytes: z.number().int().positive(),
  mime: z.string().min(1),
});

export const storySummarySchema = z.object({
  id: slug,
  title: z.string().min(1),
  description: z.string(),
  testament: z.enum(['old', 'new']),
  reference: z.string().min(1),
  coverAsset: assetSchema,
  themes: z.array(z.string()),
  estimatedMinutes: z.number().positive(),
  modes: z.array(modeSchema).min(1),
  contentVersion: z.number().int().positive(),
});

const unit = z.number().min(0).max(1);
const rectShape = { x: unit, y: unit, width: unit, height: unit };

/** A normalized rect that also fits inside the scene (x + width ≤ 1, y + height ≤ 1). */
function insideScene<T extends { x: number; y: number; width: number; height: number }>(r: T) {
  return r.x + r.width <= 1 + 1e-9 && r.y + r.height <= 1 + 1e-9;
}

export const layerSchema = z
  .object({
    ...rectShape,
    id,
    assetId: id,
    zIndex: z.number().int(),
    animation: z.enum(['none', 'sway', 'float', 'fade', 'pulse']).optional(),
    loop: z.boolean().optional(),
  })
  .refine(insideScene, { message: 'Layer must fit inside the scene' });

const hotspotAction = z.discriminatedUnion('type', [
  z.object({ type: z.literal('play-animation'), layerId: id }),
  z.object({ type: z.literal('play-audio'), assetId: id }),
  z.object({ type: z.literal('reveal-text'), text: z.string().min(1) }),
  z.object({ type: z.literal('next-scene') }),
]);

export const hotspotSchema = z
  .object({ ...rectShape, id, label: z.string().min(1), action: hotspotAction })
  .refine(insideScene, { message: 'Hotspot must fit inside the scene' });

export const sceneVariantSchema = z.object({
  text: z.string().min(1),
  narrationAssetId: id.optional(),
  captions: z
    .array(z.object({ startMs: z.number().int().min(0), endMs: z.number().int().min(0), text: z.string() }))
    .optional(),
});

export const sceneSchema = z
  .object({
    id,
    title: z.string().min(1),
    passageIds: z.array(passageId),
    layers: z.array(layerSchema),
    hotspots: z.array(hotspotSchema),
    ambientAssetId: id.optional(),
    variants: z.partialRecord(modeSchema, sceneVariantSchema),
  })
  .superRefine((scene, ctx) => {
    const seen = new Set<string>();
    scene.layers.forEach((layer, index) => {
      if (seen.has(layer.id)) {
        ctx.addIssue({ code: 'custom', message: `Duplicate layer id ${layer.id}`, path: ['layers', index, 'id'] });
      }
      seen.add(layer.id);
    });
  });

export const storyManifestSchema = storySummarySchema
  .extend({
    schemaVersion: z.literal(1),
    aspectRatio: z.number().positive(),
    assets: z.array(assetSchema),
    passageIds: z.array(passageId),
    scenes: z.array(sceneSchema).min(1),
    reflectionQuestions: z.partialRecord(modeSchema, z.array(z.string().min(1))),
    memoryVerseId: passageId.optional(),
    relatedStoryIds: z.array(slug),
  })
  .superRefine((manifest, ctx) => {
    const assetIds = new Set(manifest.assets.map((asset) => asset.id));
    if (!assetIds.has(manifest.coverAsset.id)) {
      ctx.addIssue({ code: 'custom', message: 'Cover asset must be listed in assets', path: ['coverAsset', 'id'] });
    }
    const sceneIds = new Set<string>();
    manifest.scenes.forEach((scene, s) => {
      if (sceneIds.has(scene.id)) {
        ctx.addIssue({ code: 'custom', message: `Duplicate scene id ${scene.id}`, path: ['scenes', s, 'id'] });
      }
      sceneIds.add(scene.id);
      const missingAsset = (assetId: string | undefined, path: (string | number)[]) => {
        if (assetId !== undefined && !assetIds.has(assetId)) {
          ctx.addIssue({ code: 'custom', message: `Unknown asset ${assetId}`, path: ['scenes', s, ...path] });
        }
      };
      const layerIds = new Set(scene.layers.map((layer) => layer.id));
      scene.layers.forEach((layer, l) => missingAsset(layer.assetId, ['layers', l, 'assetId']));
      missingAsset(scene.ambientAssetId, ['ambientAssetId']);
      Object.entries(scene.variants).forEach(([mode, variant]) =>
        missingAsset(variant?.narrationAssetId, ['variants', mode, 'narrationAssetId']),
      );
      scene.hotspots.forEach((hotspot, h) => {
        const { action } = hotspot;
        if (action.type === 'play-audio') missingAsset(action.assetId, ['hotspots', h, 'action', 'assetId']);
        if (action.type === 'play-animation' && !layerIds.has(action.layerId)) {
          ctx.addIssue({
            code: 'custom',
            message: `Unknown layer ${action.layerId}`,
            path: ['scenes', s, 'hotspots', h, 'action', 'layerId'],
          });
        }
      });
    });
  });

export const storyListSchema = z.object({
  items: z.array(storySummarySchema),
  nextCursor: z.string().nullable(),
});

export type Mode = z.infer<typeof modeSchema>;
export type Asset = z.infer<typeof assetSchema>;
export type StorySummary = z.infer<typeof storySummarySchema>;
export type Layer = z.infer<typeof layerSchema>;
export type Hotspot = z.infer<typeof hotspotSchema>;
export type SceneVariant = z.infer<typeof sceneVariantSchema>;
export type Scene = z.infer<typeof sceneSchema>;
export type StoryManifest = z.infer<typeof storyManifestSchema>;
export type StoryList = z.infer<typeof storyListSchema>;
