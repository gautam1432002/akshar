export interface ImagePreviewMetadata {
  dataUrl: string;
  width: number;
  height: number;
  sizeLabel: string;
}

/**
 * Reads any File or Blob into a Data URL using the browser FileReader API.
 */
export function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === "undefined") {
      reject(new Error("FileReader API is unavailable in this environment."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to read file as data URL."));
      }
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error("FileReader failed."));
    };
    reader.readAsDataURL(file);
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Reads an image File using FileReader and extracts pixel dimensions for instant preview.
 */
export async function inspectImageFile(file: File): Promise<ImagePreviewMetadata> {
  const dataUrl = await readFileAsDataUrl(file);
  return new Promise((resolve) => {
    if (typeof Image === "undefined") {
      resolve({
        dataUrl,
        width: 0,
        height: 0,
        sizeLabel: formatBytes(file.size),
      });
      return;
    }
    const img = new Image();
    img.onload = () => {
      resolve({
        dataUrl,
        width: img.naturalWidth,
        height: img.naturalHeight,
        sizeLabel: formatBytes(file.size),
      });
    };
    img.onerror = () => {
      resolve({
        dataUrl,
        width: 0,
        height: 0,
        sizeLabel: formatBytes(file.size),
      });
    };
    img.src = dataUrl;
  });
}
