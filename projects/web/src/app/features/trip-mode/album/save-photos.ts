import type { Moment } from 'shared';

const SIZE = 1080;

/** Tải ảnh rồi cắt vuông giữa khung (giống ô xem to), xuất JPEG tối đa 1080px. */
export async function squareBlob(url: string): Promise<Blob> {
  const res = await fetch(url);
  if (!res.ok) throw new Error('fetch-failed');
  const bitmap = await createImageBitmap(await res.blob());
  const side = Math.min(bitmap.width, bitmap.height);
  const out = Math.min(side, SIZE);
  const canvas = document.createElement('canvas');
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no-canvas');
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, out, out);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode-failed'))), 'image/jpeg', 0.92),
  );
}

export function photoFileName(m: Moment): string {
  const time = m.takenAt.slice(11, 16).replace(':', '');
  return `gogo-${m.dayDate}-${time}-${m.id.slice(-6)}.jpg`;
}

export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Điện thoại thì mở bảng chia sẻ của hệ thống để lưu thẳng vào Thư viện ảnh; máy tính tải file về. */
/** Trả về false khi người dùng đóng bảng chia sẻ mà không lưu. */
export async function savePhoto(blob: Blob, name: string): Promise<boolean> {
  const file = new File([blob], name, { type: blob.type });
  const mobile = window.matchMedia('(pointer: coarse)').matches;
  if (mobile && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      // Người dùng đóng bảng chia sẻ thì không báo lỗi.
      if ((error as DOMException).name === 'AbortError') return false;
    }
  }
  downloadBlob(blob, name);
  return true;
}
