import { errorEnvelopeSchema, scripturePassageSchema, storyManifestSchema, urlPolicy, type StoryManifest } from '..';

const HASH = 'a'.repeat(64);
const asset = (id: string, kind: 'image' | 'audio' = 'image') => ({
  id,
  kind,
  url: `https://cdn.example.org/${id}`,
  sha256: HASH,
  bytes: 1024,
  mime: kind === 'image' ? 'image/webp' : 'audio/mp4',
});

function validManifest(): StoryManifest {
  return {
    id: 'peace-in-the-storm',
    title: 'Peace in the Storm',
    description: 'Jesus calms the storm.',
    testament: 'new',
    reference: 'Mark 4:35–41',
    coverAsset: asset('cover'),
    themes: ['trust'],
    estimatedMinutes: 4,
    modes: ['explore'],
    contentVersion: 1,
    schemaVersion: 1,
    aspectRatio: 16 / 9,
    assets: [asset('cover'), asset('sky'), asset('boat'), asset('waves-sfx', 'audio')],
    passageIds: ['MRK.4.35-MRK.4.41'],
    scenes: [
      {
        id: 'evening-crossing',
        title: 'Crossing the lake',
        passageIds: ['MRK.4.35-MRK.4.36'],
        layers: [
          { id: 'sky', assetId: 'sky', x: 0, y: 0, width: 1, height: 1, zIndex: 0 },
          { id: 'boat', assetId: 'boat', x: 0.3, y: 0.5, width: 0.4, height: 0.3, zIndex: 2, animation: 'sway', loop: true },
        ],
        hotspots: [
          { id: 'tap-boat', label: 'The boat', x: 0.3, y: 0.5, width: 0.4, height: 0.3, action: { type: 'play-animation', layerId: 'boat' } },
          { id: 'tap-waves', label: 'The waves', x: 0, y: 0.8, width: 1, height: 0.2, action: { type: 'play-audio', assetId: 'waves-sfx' } },
        ],
        variants: { explore: { text: 'As evening came, they set out across the lake.' } },
      },
    ],
    reflectionQuestions: { explore: ['What does this story teach us about Jesus?'] },
    relatedStoryIds: ['lost-sheep'],
  };
}

function issues(manifest: unknown) {
  const result = storyManifestSchema.safeParse(manifest);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

afterEach(() => {
  urlPolicy.allowHttp = true;
});

test('a valid manifest passes', () => {
  expect(issues(validManifest())).toEqual([]);
});

test('rejects a layer outside the scene', () => {
  const m = validManifest();
  m.scenes[0].layers[1].x = 0.8; // 0.8 + 0.4 > 1
  expect(issues(m)).toContain('Layer must fit inside the scene');
});

test('rejects a rect value above 1', () => {
  const m = validManifest();
  m.scenes[0].hotspots[0].width = 1.5;
  expect(issues(m).length).toBeGreaterThan(0);
});

test('rejects duplicate layer ids', () => {
  const m = validManifest();
  m.scenes[0].layers[1].id = 'sky';
  expect(issues(m)).toContain('Duplicate layer id sky');
});

test('rejects a layer pointing at an unknown asset', () => {
  const m = validManifest();
  m.scenes[0].layers[0].assetId = 'missing';
  expect(issues(m)).toContain('Unknown asset missing');
});

test('rejects a hotspot animating an unknown layer', () => {
  const m = validManifest();
  m.scenes[0].hotspots[0].action = { type: 'play-animation', layerId: 'ghost' };
  expect(issues(m)).toContain('Unknown layer ghost');
});

test('rejects a cover asset missing from assets', () => {
  const m = validManifest();
  m.assets = m.assets.filter((a) => a.id !== 'cover');
  expect(issues(m)).toContain('Cover asset must be listed in assets');
});

test('rejects an unknown schemaVersion', () => {
  expect(issues({ ...validManifest(), schemaVersion: 2 }).length).toBeGreaterThan(0);
});

test('rejects an unknown hotspot action (no arbitrary actions from remote data)', () => {
  const m = validManifest() as unknown as { scenes: { hotspots: { action: unknown }[] }[] };
  m.scenes[0].hotspots[0].action = { type: 'eval', code: 'alert(1)' };
  expect(issues(m).length).toBeGreaterThan(0);
});

test('rejects http URLs in production, allows them in development', () => {
  const m = validManifest();
  m.coverAsset = { ...m.coverAsset, url: 'http://192.168.1.10:3000/cover' };
  m.assets[0] = m.coverAsset;
  urlPolicy.allowHttp = false;
  expect(issues(m)).toContain('URL must use HTTPS');
  urlPolicy.allowHttp = true;
  expect(issues(m)).toEqual([]);
});

test('parses the error envelope', () => {
  const parsed = errorEnvelopeSchema.parse({ error: { code: 'NOT_FOUND', message: 'Story not found', requestId: 'req_1' } });
  expect(parsed.error.requestId).toBe('req_1');
});

test('a passage needs attribution and at least one verse', () => {
  const base = {
    translation: 'BSB',
    passageId: 'MRK.4.35-MRK.4.41',
    reference: 'Mark 4:35–41',
    copyright: 'Provider copyright',
    attributionUrl: 'https://example.org/attribution',
    verses: [{ id: 'MRK.4.35', text: 'Verse text' }],
    cacheExpiresAt: null,
  };
  expect(scripturePassageSchema.safeParse(base).success).toBe(true);
  expect(scripturePassageSchema.safeParse({ ...base, copyright: '' }).success).toBe(false);
  expect(scripturePassageSchema.safeParse({ ...base, verses: [] }).success).toBe(false);
});
