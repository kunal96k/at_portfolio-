import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeImageDimensions,
  formatReadableAspectRatio,
  IMAGE_UPLOAD_GUIDES,
  resolveImageGuidePreset,
  type ImageGuidePresetId,
} from './imageUploadGuides';

test('resolveImageGuidePreset resolves every admin module and upload folder accurately', () => {
  assert.equal(resolveImageGuidePreset(undefined, 'batches').id, 'batches');
  assert.equal(resolveImageGuidePreset(undefined, 'courses').id, 'courses');
  assert.equal(resolveImageGuidePreset(undefined, 'blogs').id, 'blogs');
  assert.equal(resolveImageGuidePreset('blog-section', 'blogs').id, 'blog-section');
  assert.equal(resolveImageGuidePreset(undefined, 'gallery').id, 'gallery');
  assert.equal(
    resolveImageGuidePreset(undefined, 'video-thumbnails').id,
    'video-thumbnails'
  );
  assert.equal(
    resolveImageGuidePreset(undefined, 'testimonials').id,
    'testimonials'
  );
  assert.equal(resolveImageGuidePreset('resources-doc').id, 'resources-doc');
});

test('all module image upload guides provide dimensions, safe-zone notes, and non-empty AI prompts', () => {
  const requiredModules: ImageGuidePresetId[] = [
    'batches',
    'courses',
    'resources-doc',
    'blogs',
    'blog-section',
    'gallery',
    'video-thumbnails',
    'testimonials',
  ];

  for (const id of requiredModules) {
    const preset = IMAGE_UPLOAD_GUIDES[id];
    assert.ok(preset, `Missing guide preset for ${id}`);
    assert.ok(preset.recommendedDimensions.trim().length > 5);
    assert.ok(preset.aspectRatioLabel.trim().length > 2);
    assert.ok(preset.safeZoneNote.trim().length > 20);
    assert.ok(preset.aiPromptTemplate.trim().length > 40);
  }
});

test('formatReadableAspectRatio labels common landscape, square, and portrait ratios cleanly', () => {
  assert.equal(formatReadableAspectRatio(1024, 1024), '1:1 Square');
  assert.equal(formatReadableAspectRatio(1280, 800), '16:10 Landscape');
  assert.equal(formatReadableAspectRatio(1280, 720), '16:9 Widescreen');
  assert.equal(formatReadableAspectRatio(1200, 900), '4:3 Landscape');
});

test('analyzeImageDimensions flags square 1024x1024 poster in 16:10 batches card as cropping risk and accepts 1280x800', () => {
  const batchGuide = IMAGE_UPLOAD_GUIDES.batches;

  const squareMismatch = analyzeImageDimensions(1024, 1024, batchGuide);
  assert.ok(squareMismatch);
  assert.equal(squareMismatch.aspectMismatch, true);
  assert.equal(squareMismatch.mismatchSeverity, 'warning');
  assert.match(squareMismatch.message, /Cropping risk/i);
  assert.match(squareMismatch.message, /top and bottom edges/i);

  const exactFit = analyzeImageDimensions(1280, 800, batchGuide);
  assert.ok(exactFit);
  assert.equal(exactFit.aspectMismatch, false);
  assert.equal(exactFit.lowResolution, false);
  assert.equal(exactFit.mismatchSeverity, 'ok');
  assert.match(exactFit.message, /Great fit/i);

  const lowRes = analyzeImageDimensions(640, 400, batchGuide);
  assert.ok(lowRes);
  assert.equal(lowRes.aspectMismatch, false);
  assert.equal(lowRes.lowResolution, true);
  assert.equal(lowRes.mismatchSeverity, 'warning');
});

test('analyzeImageDimensions validates 1:1 circular avatar guidance for testimonials', () => {
  const testimonialGuide = IMAGE_UPLOAD_GUIDES.testimonials;

  const squarePortrait = analyzeImageDimensions(600, 600, testimonialGuide);
  assert.ok(squarePortrait);
  assert.equal(squarePortrait.mismatchSeverity, 'ok');

  const wideBanner = analyzeImageDimensions(1280, 720, testimonialGuide);
  assert.ok(wideBanner);
  assert.equal(wideBanner.aspectMismatch, true);
  assert.match(wideBanner.message, /left and right edges/i);
});
