import { claude } from './host';

/** Hands a file to the person. Resolves to false if they said no or it could not be saved. */
export async function save(filename: string, blob: Blob): Promise<boolean> {
  if (claude) {
    const downloads = await claude.use('downloads').catch(() => null);
    if (!downloads) return false;
    return downloads.save({ filename, data: blob }).then(() => true, () => false);
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

export const canShare = () => {
  try {
    return !claude && Boolean(navigator.canShare?.({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }));
  } catch {
    return false;
  }
};
export const share = (filename: string, blob: Blob) =>
  navigator.share({ files: [new File([blob], filename, { type: blob.type })] }).then(() => true, () => false);

/** A fingerprint that changes if even one dot of the file changes. */
export async function sha256(blob: Blob): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
