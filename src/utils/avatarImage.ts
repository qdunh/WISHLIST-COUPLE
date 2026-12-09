export const AVATAR_MAX_LENGTH = 40000;
const HTTP_URL_REGEX = /^https?:\/\/.+/i;
const SAFE_DATA_IMAGE_REGEX =
  /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function isValidAvatarSrc(src: string): boolean {
  const trimmed = src.trim();
  if (trimmed === '') return true;
  if (trimmed.length > AVATAR_MAX_LENGTH) return false;
  if (HTTP_URL_REGEX.test(trimmed)) {
    return trimmed.length <= 500;
  }
  return SAFE_DATA_IMAGE_REGEX.test(trimmed);
}

export function sanitizeAvatarSrc(src: string | null | undefined): string {
  const trimmed = (src ?? '').trim();
  return isValidAvatarSrc(trimmed) ? trimmed : '';
}

export function getPartnerInitial(name: string | null | undefined): string {
  const clean = (name ?? '').trim();
  if (!clean) return '?';
  return clean.charAt(0).toUpperCase();
}

export async function resizeImageFileToAvatarDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Vui lòng chọn tệp hình ảnh (JPG, PNG hoặc WebP).');
  }
  if (file.type === 'image/svg+xml') {
    throw new Error('Không hỗ trợ định dạng SVG cho ảnh đại diện.');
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

    const size = 160;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Trình duyệt không hỗ trợ xử lý ảnh.');
    }

    const minSide = Math.min(img.width, img.height);
    const sx = (img.width - minSide) / 2;
    const sy = (img.height - minSide) / 2;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

    let dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    if (dataUrl.length > AVATAR_MAX_LENGTH) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.6);
    }
    if (dataUrl.length > AVATAR_MAX_LENGTH) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.4);
    }
    if (!isValidAvatarSrc(dataUrl)) {
      throw new Error('Không thể nén ảnh xuống kích thước cho phép.');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
