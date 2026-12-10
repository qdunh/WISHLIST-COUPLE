export const WISH_CUSTOM_IMAGE_MAX_LENGTH = 80000;
export const WISH_IMAGE_URL_MAX_LENGTH = 500;

const HTTP_URL_REGEX = /^https?:\/\/.+/i;
const SAFE_DATA_IMAGE_REGEX =
  /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function extractGoogleDriveFileId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== 'drive.google.com' && host !== 'docs.google.com') {
    return null;
  }

  const fileMatch = /\/file\/d\/([a-zA-Z0-9_-]{10,})/.exec(parsed.pathname);
  if (fileMatch?.[1]) {
    return fileMatch[1];
  }

  const dMatch = /\/d\/([a-zA-Z0-9_-]{10,})/.exec(parsed.pathname);
  if (dMatch?.[1] && parsed.pathname.includes('/uc')) {
    return dMatch[1];
  }

  const idParam = parsed.searchParams.get('id');
  if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) {
    return idParam;
  }

  return null;
}

export function normalizeWishImageInput(raw: string): {
  url: string;
  isGoogleDrive: boolean;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { url: '', isGoogleDrive: false };
  }

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return {
      url: `https://drive.google.com/thumbnail?id=${driveId}&sz=w1200`,
      isGoogleDrive: true,
    };
  }

  const isDriveHost = /^https?:\/\/(?:drive|lh3\.googleusercontent)\.com\//i.test(
    trimmed
  );
  return { url: trimmed, isGoogleDrive: isDriveHost };
}

export function isValidWishImageSrc(src: string): boolean {
  const trimmed = src.trim();
  if (trimmed === '') return true;
  if (trimmed.length > WISH_CUSTOM_IMAGE_MAX_LENGTH) return false;
  if (HTTP_URL_REGEX.test(trimmed)) {
    return trimmed.length <= WISH_IMAGE_URL_MAX_LENGTH;
  }
  return SAFE_DATA_IMAGE_REGEX.test(trimmed);
}

export async function resizeImageFileToWishDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Vui lòng chọn tệp hình ảnh (JPG, PNG hoặc WebP).');
  }
  if (file.type === 'image/svg+xml') {
    throw new Error('Không hỗ trợ định dạng SVG cho ảnh minh họa.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Ảnh quá lớn (tối đa 10 MB).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể đọc tệp ảnh này.'));
      el.src = objectUrl;
    });

    const maxDim = 640;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Trình duyệt không hỗ trợ xử lý ảnh.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    if (dataUrl.length > WISH_CUSTOM_IMAGE_MAX_LENGTH) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.62);
    }
    if (dataUrl.length > WISH_CUSTOM_IMAGE_MAX_LENGTH) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.45);
    }
    if (!isValidWishImageSrc(dataUrl)) {
      throw new Error('Không thể nén ảnh xuống kích thước cho phép.');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
