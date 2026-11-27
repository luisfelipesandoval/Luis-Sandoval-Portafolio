/**
 * Genera bajo demanda (únicamente cuando el usuario toca Play) un archivo de video real reproducible
 * en un elemento <video> nativo para los trabajos de demostración ("synthetic-demo://..."),
 * soportando formato horizontal (16:9) y vertical (9:16) a todo color sin depender de servidores externos.
 * Para cualquier enlace real (.mp4 de Cloudinary), devuelve el enlace directo tal cual.
 */
const blobCache = new Map<string, string>();

export async function resolvePlayableVideoUrl(url: string): Promise<string> {
  if (!url.startsWith('synthetic-demo://')) {
    return url;
  }
  const cached = blobCache.get(url);
  if (cached) return cached;

  const isVertical = url.includes('vertical');
  const width = isVertical ? 540 : 960;
  const height = isVertical ? 960 : 540;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof MediaRecorder === 'undefined') {
    return url;
  }

  const stream = canvas.captureStream(30);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : MediaRecorder.isTypeSupported('video/webm')
    ? 'video/webm'
    : '';

  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  const recordingPromise = new Promise<string>((resolve) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      const objectUrl = URL.createObjectURL(blob);
      blobCache.set(url, objectUrl);
      resolve(objectUrl);
    };
  });

  recorder.start();

  const totalFrames = 90; // 3 segundos a 30fps
  for (let frame = 0; frame < totalFrames; frame++) {
    const progress = frame / totalFrames;

    // Fondo dinámico a todo color (para contrastar con la UI en blanco y negro)
    const grad = ctx.createLinearGradient(0, 0, width, height);
    if (isVertical) {
      grad.addColorStop(0, `hsl(${(280 + progress * 80) % 360}, 85%, 22%)`);
      grad.addColorStop(0.5, `hsl(${(330 + progress * 90) % 360}, 90%, 42%)`);
      grad.addColorStop(1, `hsl(${(200 + progress * 100) % 360}, 90%, 28%)`);
    } else {
      grad.addColorStop(0, `hsl(${(18 + progress * 60) % 360}, 92%, 38%)`);
      grad.addColorStop(0.5, `hsl(${(210 + progress * 80) % 360}, 88%, 25%)`);
      grad.addColorStop(1, `hsl(${(170 + progress * 60) % 360}, 90%, 35%)`);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Anillos geométricos luminosos
    const centerX = width / 2;
    const centerY = height / 2;
    for (let i = 1; i <= 4; i++) {
      const radius = ((progress * 180 + i * 75) % (Math.min(width, height) * 0.48));
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `hsla(${(progress * 360 + i * 65) % 360}, 95%, 72%, ${0.65 - i * 0.12})`;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Etiqueta de reel a color
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${isVertical ? 34 : 42}px Outfit, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(
      isVertical ? 'REEL VERTICAL 9:16' : 'SHOWREEL COMERCIAL 16:9',
      centerX,
      centerY - 10
    );

    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = `500 ${isVertical ? 20 : 22}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(
      `COLOR · MOTION GRAPHICS · ${(progress * 3).toFixed(1)}s`,
      centerX,
      centerY + 34
    );

    await new Promise((r) => setTimeout(r, 12));
  }

  recorder.stop();
  return recordingPromise;
}
