import assert from 'node:assert/strict';
import test from 'node:test';
import {
  generateNextVideoCode,
  validateVideoForm,
} from '../../admin-dashboard/utils/adminLogic';
import type { VideoFormPayload } from '../../admin-dashboard/videos/types/video';
import {
  buildEmptyPublicVideoPage,
  fetchPublicVideoPageAsync,
  formatDurationSecs,
  getPublicVideoDownloadUrl,
  getVideoTypeLabel,
  parseVideoDurationInput,
  type VideoItem,
} from './videoService';

function createSampleVideo(overrides: Partial<VideoItem> = {}): VideoItem {
  return {
    id: '10',
    videoCode: 'VIDEO-010',
    title: 'Cisco BGP Lab Walkthrough',
    description: 'Enterprise peering lab demo.',
    category: 'Lab Demo',
    tags: ['cisco', 'bgp'],
    videoType: 'YOUTUBE',
    originalUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    fileStreamUrl: '',
    fileName: '',
    fileSizeBytes: null,
    fileSizeLabel: '',
    mimeType: '',
    hasFile: false,
    durationSecs: 750,
    durationFormatted: '12:30',
    thumbnailUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    thumbnailName: '',
    downloadable: false,
    featured: true,
    displayOrder: 1,
    status: 'Published',
    publishedAt: '2026-11-30',
    createdAt: '2026-11-30T10:00:00Z',
    updatedAt: '2026-11-30T10:00:00Z',
    ...overrides,
  };
}

function createSampleFormPayload(
  overrides: Partial<VideoFormPayload> = {}
): VideoFormPayload {
  return {
    videoCode: 'VIDEO-001',
    title: 'Red Hat Linux LVM Snapshot Demo',
    description: 'Step-by-step live volume snapshot and rollback.',
    category: 'Lab Demo',
    tags: ['rhel', 'lvm'],
    originalUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    storedFilePath: '',
    filePath: '',
    fileName: '',
    mimeType: '',
    fileSizeBytes: null,
    removeFile: false,
    thumbnailUrl: '',
    thumbnailName: '',
    durationSecs: 420,
    downloadable: false,
    featured: false,
    displayOrder: 1,
    status: 'Published',
    publishedAt: '2026-11-30',
    ...overrides,
  };
}

test('buildEmptyPublicVideoPage uses 12-item default page size and empty stats', () => {
  const empty = buildEmptyPublicVideoPage();
  assert.equal(empty.items.length, 0);
  assert.equal(empty.size, 12);
  assert.equal(empty.page, 0);
  assert.equal(empty.totalPages, 1);
  assert.equal(empty.stats.total, 0);
  assert.deepEqual(empty.availableCategories, []);

  const custom = buildEmptyPublicVideoPage({ page: 2, size: 10 });
  assert.equal(custom.page, 2);
  assert.equal(custom.size, 10);
});

test('formatDurationSecs and parseVideoDurationInput handle MM:SS, HH:MM:SS, minutes, seconds, and invalid bounds', () => {
  assert.equal(formatDurationSecs(null), null);
  assert.equal(formatDurationSecs(0), null);
  assert.equal(formatDurationSecs(65), '1:05');
  assert.equal(formatDurationSecs(3665), '1:01:05');

  assert.deepEqual(parseVideoDurationInput(''), { seconds: null });
  assert.deepEqual(parseVideoDurationInput('12:30'), { seconds: 750 });
  assert.deepEqual(parseVideoDurationInput('1:05:00'), { seconds: 3900 });
  assert.deepEqual(parseVideoDurationInput('15m'), { seconds: 900 });
  assert.deepEqual(parseVideoDurationInput('90'), { seconds: 90 });

  assert.ok(parseVideoDurationInput('12:75').error);
  assert.ok(parseVideoDurationInput('25:00:00').error);
  assert.ok(parseVideoDurationInput('abc').error);
});

test('getVideoTypeLabel returns human-readable badge names', () => {
  assert.equal(getVideoTypeLabel('YOUTUBE'), 'YouTube');
  assert.equal(getVideoTypeLabel('GOOGLE_DRIVE'), 'Google Drive');
  assert.equal(getVideoTypeLabel('SERVER_FILE'), 'Uploaded Clip');
  assert.equal(getVideoTypeLabel('DIRECT_URL'), 'Direct Video');
});

test('getPublicVideoDownloadUrl enforces Preview-Only policy for external embeds and disabled items', () => {
  assert.equal(
    getPublicVideoDownloadUrl(
      createSampleVideo({ videoType: 'YOUTUBE', downloadable: true })
    ),
    null
  );
  assert.equal(
    getPublicVideoDownloadUrl(
      createSampleVideo({
        videoType: 'GOOGLE_DRIVE',
        originalUrl: 'https://drive.google.com/file/d/abc/view',
        downloadable: true,
      })
    ),
    null
  );
  assert.equal(
    getPublicVideoDownloadUrl(
      createSampleVideo({
        videoType: 'SERVER_FILE',
        fileStreamUrl: '/api/videos/10/file',
        downloadable: false,
      })
    ),
    null
  );
  assert.equal(
    getPublicVideoDownloadUrl(
      createSampleVideo({
        videoType: 'SERVER_FILE',
        fileStreamUrl: 'https://api.example.com/api/videos/10/file',
        downloadable: true,
      })
    ),
    'https://api.example.com/api/videos/10/file?download=true'
  );
  assert.equal(
    getPublicVideoDownloadUrl(
      createSampleVideo({
        videoType: 'DIRECT_URL',
        originalUrl: 'https://cdn.example.com/demo.mp4',
        downloadable: true,
      })
    ),
    'https://cdn.example.com/demo.mp4'
  );
});

test('generateNextVideoCode skips existing codes and formats zero-padded suffix', () => {
  assert.equal(generateNextVideoCode([]), 'VIDEO-001');
  assert.equal(
    generateNextVideoCode(['VIDEO-001', 'VIDEO-004']),
    'VIDEO-005'
  );
});

test('validateVideoForm validates URL vs server upload modes and blocks dangerous markup', () => {
  const validUrlErrors = validateVideoForm(createSampleFormPayload(), 'url');
  assert.deepEqual(validUrlErrors, {});

  const missingUrlErrors = validateVideoForm(
    createSampleFormPayload({ originalUrl: '   ' }),
    'url'
  );
  assert.ok(missingUrlErrors.originalUrl);

  const badProtocolErrors = validateVideoForm(
    createSampleFormPayload({ originalUrl: 'javascript:alert(1)' }),
    'url'
  );
  assert.ok(badProtocolErrors.originalUrl);

  const missingUploadErrors = validateVideoForm(
    createSampleFormPayload({ storedFilePath: '', filePath: '' }),
    'upload'
  );
  assert.ok(missingUploadErrors.storedFilePath);

  const validUploadErrors = validateVideoForm(
    createSampleFormPayload({ storedFilePath: 'videos/clip.mp4' }),
    'upload'
  );
  assert.deepEqual(validUploadErrors, {});

  const xssTitleErrors = validateVideoForm(
    createSampleFormPayload({ title: '<script>alert(1)</script>' }),
    'url'
  );
  assert.ok(xssTitleErrors.title);
});

test('fetchPublicVideoPageAsync returns empty fallback in non-browser SSR environment and sanitizes browser responses', async () => {
  const ssrResult = await fetchPublicVideoPageAsync({ page: 0, size: 12 });
  assert.equal(ssrResult.fromApi, false);
  assert.equal(ssrResult.page.items.length, 0);

  const originalWindow = globalThis.window;
  const originalFetch = globalThis.fetch;

  try {
    (globalThis as unknown as { window: Record<string, unknown> }).window = {};
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          data: {
            items: [
              createSampleVideo({
                id: '42',
                videoType: 'YOUTUBE',
                downloadable: true,
                durationSecs: 125,
                durationFormatted: null,
              }),
            ],
            page: 0,
            size: 12,
            totalItems: 1,
            totalPages: 1,
            hasNext: false,
            hasPrevious: false,
            stats: { total: 1, published: 1, drafts: 0, featured: 1 },
            availableCategories: ['Lab Demo'],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch;

    const apiResult = await fetchPublicVideoPageAsync({ featuredOnly: true });
    assert.equal(apiResult.fromApi, true);
    assert.equal(apiResult.page.items.length, 1);
    assert.equal(apiResult.page.items[0].downloadable, false);
    assert.equal(apiResult.page.items[0].durationFormatted, '2:05');
  } finally {
    globalThis.fetch = originalFetch;
    if (originalWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window: unknown }).window = originalWindow;
    }
  }
});
