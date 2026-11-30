export type ImageGuidePresetId =
  | 'batches'
  | 'courses'
  | 'blogs'
  | 'blog-section'
  | 'gallery'
  | 'video-thumbnails'
  | 'testimonials'
  | 'resources-doc'
  | 'media';

export interface ImageUploadGuidePreset {
  id: ImageGuidePresetId;
  moduleGroup: 'Curriculum' | 'Publishing' | 'Engagement' | 'General';
  moduleName: string;
  aspectRatioLabel: string;
  targetRatio: number;
  previewAspectClass: string;
  isCircularAvatar?: boolean;
  recommendedDimensions: string;
  minWidth: number;
  minHeight: number;
  maxFileSizeMb: number;
  whereShown: string;
  safeZoneNote: string;
  sampleLayoutLabel: string;
  aiPromptTemplate: string;
}

export const IMAGE_UPLOAD_GUIDES: Record<ImageGuidePresetId, ImageUploadGuidePreset> = {
  batches: {
    id: 'batches',
    moduleGroup: 'Curriculum',
    moduleName: 'Batches Cover Banner',
    aspectRatioLabel: '16:10 Landscape',
    targetRatio: 16 / 10,
    previewAspectClass: 'aspect-[16/10]',
    recommendedDimensions: '1280 × 800 px (or 1600 × 1000 px)',
    minWidth: 960,
    minHeight: 600,
    maxFileSizeMb: 5,
    whereShown: 'Homepage Upcoming Batches & /upcoming-batches cards + modal',
    safeZoneNote:
      'Keep batch title, trainer photo, schedule badges, and phone numbers inside the inner 80% safe zone (leave 10% top & bottom margin clear of text so cards never clip headlines).',
    sampleLayoutLabel: '16:10 Wide Banner (1280×800 px) · Center 80% Text Safe Zone',
    aiPromptTemplate:
      'Create a clean 16:10 widescreen (1280x800 px) IT training batch announcement banner, horizontal landscape layout. Keep all headlines, trainer portrait, bullet highlights, batch date/time, and contact number strictly inside the center 80% safe zone with generous padding along top and bottom edges so nothing gets cropped. Modern dark navy and bright accent palette, crisp legible typography, high contrast, no clipped border text.',
  },
  courses: {
    id: 'courses',
    moduleGroup: 'Curriculum',
    moduleName: 'Course / Domain Thumbnail',
    aspectRatioLabel: '16:10 Landscape',
    targetRatio: 16 / 10,
    previewAspectClass: 'aspect-[16/10]',
    recommendedDimensions: '1280 × 800 px (or 1600 × 1000 px)',
    minWidth: 960,
    minHeight: 600,
    maxFileSizeMb: 5,
    whereShown: 'Course domain metadata, link previews, and curriculum showcase cards',
    safeZoneNote:
      'Use clean lab/infrastructure photography or centered visual emblems with 12% margin around all 4 edges.',
    sampleLayoutLabel: '16:10 Landscape (1280×800 px) · Balanced Editorial Frame',
    aiPromptTemplate:
      'Generate a 16:10 horizontal landscape (1280x800 px) editorial tech illustration representing [COURSE TOPIC, e.g., Red Hat Linux / Cisco Networking / AWS Cloud]. Place the main visual focal point inside the center 80% safe zone with clean edge margins and subtle dark gradient lighting, zero tiny edge text.',
  },
  'resources-doc': {
    id: 'resources-doc',
    moduleGroup: 'Curriculum',
    moduleName: 'Resources & Notes PDF Pages',
    aspectRatioLabel: 'A4 Portrait (or 16:9 Slides)',
    targetRatio: 1 / 1.414,
    previewAspectClass: 'aspect-[3/4]',
    recommendedDimensions: 'A4 Portrait 1240 × 1754 px (or 1920 × 1080 px Slides)',
    minWidth: 800,
    minHeight: 1000,
    maxFileSizeMb: 50,
    whereShown: 'Protected online workbook & study PDF reader on /resources',
    safeZoneNote:
      'Resources accept PDF, DOCX, PPTX, TXT, PKT & ZIP files (use PDF for live page preview). When generating PDF cover pages or lab topology images, leave 60 px page margins so watermark overlays stay unobtrusive.',
    sampleLayoutLabel: 'A4 Portrait (1240×1754 px) / 16:9 Slides · Clean Margin Layout',
    aiPromptTemplate:
      'Design an A4 vertical portrait (1240x1754 px, ~1:1.41 ratio) clean study workbook cover or technical topology diagram on a crisp white/light slate background. Keep 10% empty margin around all sides, bold readable heading centered in upper-middle area, high-resolution vector diagram styling.',
  },
  blogs: {
    id: 'blogs',
    moduleGroup: 'Publishing',
    moduleName: 'Blog Cover Banner',
    aspectRatioLabel: '16:10 Landscape',
    targetRatio: 16 / 10,
    previewAspectClass: 'aspect-[16/10]',
    recommendedDimensions: '1280 × 800 px (or 1600 × 1000 px)',
    minWidth: 960,
    minHeight: 600,
    maxFileSizeMb: 5,
    whereShown: '/blogs cards & Homepage preview (16:10) + Article Hero (16:9)',
    safeZoneNote:
      'Center your subject vertically within the middle 80% so switching between 16:10 cards and 16:9 article heroes never crops heads/icons, and keep top-right corner uncluttered for the Featured badge.',
    sampleLayoutLabel: '16:10 Hero Cover (1280×800 px) · Top-Right Badge Clear',
    aiPromptTemplate:
      'Create a 16:10 horizontal landscape (1280x800 px) editorial tech blog cover image about [BLOG TOPIC]. Keep the central subject in the middle 80% safe zone (works in both 16:10 and 16:9 crop), leave the top-right corner visually quiet for a website pill badge, modern realistic studio photography or 3D isometric infrastructure aesthetic, no embedded body text.',
  },
  'blog-section': {
    id: 'blog-section',
    moduleGroup: 'Publishing',
    moduleName: 'Blog Section Diagram / Photo',
    aspectRatioLabel: '16:10 Single / 4:3 Grid',
    targetRatio: 16 / 10,
    previewAspectClass: 'aspect-[16/10]',
    recommendedDimensions: '1200 × 750 px (16:10) or 1200 × 900 px (4:3)',
    minWidth: 800,
    minHeight: 500,
    maxFileSizeMb: 5,
    whereShown: 'Inside Blog article sections (/blogs/<slug>)',
    safeZoneNote:
      'Single section images render at 16:10; 2+ images in the same section render side-by-side at 4:3. Keep labels inside the inner 85% frame.',
    sampleLayoutLabel: '16:10 Single Diagram (1200×750 px) · Clear Padding',
    aiPromptTemplate:
      'Generate a crisp 16:10 landscape (1200x750 px) technical diagram / lab setup illustration showing [CONCEPT] with generous outer whitespace (10% border padding) so labels never touch card edges.',
  },
  gallery: {
    id: 'gallery',
    moduleGroup: 'Publishing',
    moduleName: 'Gallery Photo',
    aspectRatioLabel: '4:3 Landscape',
    targetRatio: 4 / 3,
    previewAspectClass: 'aspect-[4/3]',
    recommendedDimensions: '1200 × 900 px (or 1600 × 1200 px)',
    minWidth: 800,
    minHeight: 600,
    maxFileSizeMb: 5,
    whereShown: '/gallery cards & Homepage Gallery showcase (4:3) + Lightbox modal',
    safeZoneNote:
      'Keep people, server racks, and workshop signage within the inner 85% frame, and leave the top-right corner clear for the Featured pill.',
    sampleLayoutLabel: '4:3 Classic Photo (1200×900 px) · Inner 85% Subject Framing',
    aiPromptTemplate:
      'Generate a natural, sharp 4:3 horizontal landscape (1200x900 px) photograph of [LAB / WORKSHOP SCENE], with main subjects and faces framed comfortably in the inner 85% area away from top/bottom borders and top-right corner clear.',
  },
  'video-thumbnails': {
    id: 'video-thumbnails',
    moduleGroup: 'Publishing',
    moduleName: 'Video Cover Thumbnail',
    aspectRatioLabel: '16:9 Widescreen',
    targetRatio: 16 / 9,
    previewAspectClass: 'aspect-video',
    recommendedDimensions: '1280 × 720 px (or 1920 × 1080 px HD)',
    minWidth: 960,
    minHeight: 540,
    maxFileSizeMb: 10,
    whereShown: '/videos cards, Homepage Videos carousel & Playback modal (16:9)',
    safeZoneNote:
      'Leave center clear for the Play button overlay, top-right clear for Featured badge, and bottom-right clear for the video duration pill (e.g. 12:30).',
    sampleLayoutLabel: '16:9 HD Thumbnail (1280×720 px) · Center Play & Corner Badges Clear',
    aiPromptTemplate:
      'Create a 16:9 widescreen (1280x720 px) video cover thumbnail for "[VIDEO TITLE]". Place concise 3-4 word headline on the left third and main visual subject balanced clearly, keeping the center clean for a video play button, top-right corner clear for a Featured pill, and bottom-right corner dark/clear for a timestamp label. Sharp lighting, high contrast.',
  },
  testimonials: {
    id: 'testimonials',
    moduleGroup: 'Engagement',
    moduleName: 'Student Testimonial Avatar',
    aspectRatioLabel: '1:1 Square (Circular Crop)',
    targetRatio: 1,
    previewAspectClass: 'aspect-square',
    isCircularAvatar: true,
    recommendedDimensions: '600 × 600 px (or 512 × 512 px)',
    minWidth: 300,
    minHeight: 300,
    maxFileSizeMb: 5,
    whereShown: 'Homepage Testimonials carousel & /testimonials circular avatars (1:1)',
    safeZoneNote:
      'Center the face inside an imaginary circle with ~15% empty headroom above the hair so rounded-full circular framing never clips forehead or chin.',
    sampleLayoutLabel: '1:1 Square Headshot (600×600 px) · Face Centered for Circle Crop',
    aiPromptTemplate:
      'Generate a realistic 1:1 square (600x600 px) professional studio portrait headshot of an IT engineer / student smiling warmly against a clean soft neutral background, face centered with 15% headroom above hair so it crops neatly into a circular avatar.',
  },
  media: {
    id: 'media',
    moduleGroup: 'General',
    moduleName: 'General Media Image',
    aspectRatioLabel: '16:10 Landscape',
    targetRatio: 16 / 10,
    previewAspectClass: 'aspect-[16/10]',
    recommendedDimensions: '1280 × 800 px',
    minWidth: 800,
    minHeight: 500,
    maxFileSizeMb: 5,
    whereShown: 'General website cards and shared media embeds',
    safeZoneNote:
      'Use 16:10 landscape framing and keep key visuals inside the inner 80% safe zone.',
    sampleLayoutLabel: '16:10 Landscape (1280×800 px)',
    aiPromptTemplate:
      'Create a clean 16:10 landscape (1280x800 px) high-resolution graphic with all essential details kept inside the center 80% safe zone.',
  },
};

export function resolveImageGuidePreset(
  guideId?: ImageGuidePresetId,
  uploadFolder?: string
): ImageUploadGuidePreset {
  if (guideId && IMAGE_UPLOAD_GUIDES[guideId]) {
    return IMAGE_UPLOAD_GUIDES[guideId];
  }
  switch (uploadFolder) {
    case 'batches':
      return IMAGE_UPLOAD_GUIDES.batches;
    case 'courses':
      return IMAGE_UPLOAD_GUIDES.courses;
    case 'blogs':
      return IMAGE_UPLOAD_GUIDES.blogs;
    case 'gallery':
      return IMAGE_UPLOAD_GUIDES.gallery;
    case 'video-thumbnails':
      return IMAGE_UPLOAD_GUIDES['video-thumbnails'];
    case 'testimonials':
      return IMAGE_UPLOAD_GUIDES.testimonials;
    default:
      return IMAGE_UPLOAD_GUIDES.media;
  }
}

export function formatReadableAspectRatio(width: number, height: number): string {
  if (width <= 0 || height <= 0) return 'Unknown';
  const ratio = width / height;
  const knownRatios: Array<{ target: number; label: string }> = [
    { target: 1, label: '1:1 Square' },
    { target: 4 / 3, label: '4:3 Landscape' },
    { target: 3 / 4, label: '3:4 Portrait' },
    { target: 16 / 10, label: '16:10 Landscape' },
    { target: 10 / 16, label: '10:16 Portrait' },
    { target: 16 / 9, label: '16:9 Widescreen' },
    { target: 9 / 16, label: '9:16 Vertical' },
    { target: 3 / 2, label: '3:2 Landscape' },
    { target: 2 / 3, label: '2:3 Portrait' },
  ];
  for (const candidate of knownRatios) {
    if (Math.abs(ratio - candidate.target) / candidate.target <= 0.04) {
      return candidate.label;
    }
  }
  return `${ratio.toFixed(2)}:1 (${width > height ? 'Landscape' : 'Portrait'})`;
}

export interface ImageDimensionCheckResult {
  width: number;
  height: number;
  actualRatio: number;
  actualRatioLabel: string;
  aspectMismatch: boolean;
  lowResolution: boolean;
  mismatchSeverity: 'ok' | 'warning';
  message: string;
}

/**
 * Evaluates natural pixel dimensions against the target card/avatar container ratio
 * to warn admins before publishing images whose text/edges would get cropped.
 */
export function analyzeImageDimensions(
  naturalWidth: number,
  naturalHeight: number,
  guide: ImageUploadGuidePreset
): ImageDimensionCheckResult | null {
  if (
    !Number.isFinite(naturalWidth) ||
    !Number.isFinite(naturalHeight) ||
    naturalWidth <= 0 ||
    naturalHeight <= 0
  ) {
    return null;
  }

  const actualRatio = naturalWidth / naturalHeight;
  const actualRatioLabel = formatReadableAspectRatio(naturalWidth, naturalHeight);
  const deviation = Math.abs(actualRatio - guide.targetRatio) / guide.targetRatio;

  const aspectMismatch = deviation > 0.14;
  const lowResolution =
    naturalWidth < guide.minWidth || naturalHeight < guide.minHeight;

  if (aspectMismatch) {
    const cropDirection =
      actualRatio < guide.targetRatio
        ? 'top and bottom edges'
        : 'left and right edges';
    return {
      width: naturalWidth,
      height: naturalHeight,
      actualRatio,
      actualRatioLabel,
      aspectMismatch: true,
      lowResolution,
      mismatchSeverity: 'warning',
      message: `Cropping risk: uploaded image is ${naturalWidth}×${naturalHeight} px (${actualRatioLabel}), while ${guide.moduleName} cards expect ${guide.aspectRatioLabel} (${guide.recommendedDimensions}). Card framing may cut off ${cropDirection} unless text stays inside the inner safe zone.`,
    };
  }

  if (lowResolution) {
    return {
      width: naturalWidth,
      height: naturalHeight,
      actualRatio,
      actualRatioLabel,
      aspectMismatch: false,
      lowResolution: true,
      mismatchSeverity: 'warning',
      message: `Low resolution: ${naturalWidth}×${naturalHeight} px is smaller than recommended ${guide.recommendedDimensions} and may look blurry on Retina screens.`,
    };
  }

  return {
    width: naturalWidth,
    height: naturalHeight,
    actualRatio,
    actualRatioLabel,
    aspectMismatch: false,
    lowResolution: false,
    mismatchSeverity: 'ok',
    message: `Great fit: ${naturalWidth}×${naturalHeight} px (${actualRatioLabel}) matches ${guide.aspectRatioLabel}.`,
  };
}
