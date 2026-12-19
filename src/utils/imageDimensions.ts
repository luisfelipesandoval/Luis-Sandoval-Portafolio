/**
 * Mide el ancho y alto natural de una imagen en el navegador para guardarlos junto al trabajo
 * y evitar saltos de diseño (CLS) en la cuadrícula tipo mosaico.
 */
export function measureImageDimensions(
  url: string,
  timeoutMs: number = 4000
): Promise<{ width: number; height: number } | null> {
  if (!url || typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    let settled = false;

    const finish = (result: { width: number; height: number } | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      resolve(result);
    };

    const timer = window.setTimeout(() => finish(null), timeoutMs);

    img.onload = () => {
      const width = Math.round(img.naturalWidth || 0);
      const height = Math.round(img.naturalHeight || 0);
      if (width > 0 && height > 0 && width <= 20000 && height <= 20000) {
        finish({ width, height });
      } else {
        finish(null);
      }
    };

    img.onerror = () => finish(null);
    img.src = url;
  });
}
