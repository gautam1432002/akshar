import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { isFirebaseConfigured, storage } from "@/lib/firebase/client";

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

export async function uploadMediaFile(params: {
  file: File;
  folder: string;
}): Promise<string> {
  const { file, folder } = params;

  if (!isFirebaseConfigured || !storage) {
    // Preview mode fallback: encode smaller files as data URLs
    if (file.size > 4 * 1024 * 1024) {
      throw new Error(
        "In local preview mode without Firebase Storage, keep files under 4 MB."
      );
    }
    return fileToDataUrl(file);
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${folder}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file, {
    contentType: file.type || "application/octet-stream",
  });
  return getDownloadURL(storageRef);
}
