/** Menyalin teks. `false` bila browser menolak, supaya "Tersalin" tidak muncul padahal gagal. */
export async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}
