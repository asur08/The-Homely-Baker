/** Largest photo we accept before shrinking (phone cameras often make 5–12 MB photos). */
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.length > 0) {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the selected image.'));
    img.src = dataUrl;
  });
}

/**
 * Validates image MIME and <= 15 MB file size, reads as a data URL, and downscales on canvas
 * to fit within `maxDim`. Falls back cleanly to the raw FileReader data URL when canvas 2D
 * is unavailable (e.g. jsdom).
 */
export async function resizeImageToDataUrl(file: File, maxDim = 1200): Promise<string> {
  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('Please upload an image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image must be 15 MB or smaller.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return rawDataUrl;
  }

  const probeCanvas = document.createElement('canvas');
  if (typeof probeCanvas.getContext !== 'function' || !probeCanvas.getContext('2d')) {
    return rawDataUrl;
  }

  try {
    const img = await loadImage(rawDataUrl);
    const largest = Math.max(img.width, img.height);
    if (!largest || largest <= maxDim) {
      return rawDataUrl;
    }

    const scale = maxDim / largest;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return rawDataUrl;
    }

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const resized = canvas.toDataURL('image/jpeg', 0.82);
    return resized.startsWith('data:image/') ? resized : rawDataUrl;
  } catch {
    return rawDataUrl;
  }
}
