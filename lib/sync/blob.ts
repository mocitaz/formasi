// head membaca metadata dari API penyimpanan. GET publik bisa melewati CDN,
// sehingga gunakan ETag sebagai versi URL dan cocokkan lagi sebelum publikasi.
export async function blobHead(key: string) {
  const { head, BlobNotFoundError } = await import("@vercel/blob");
  try {
    const item = await head(key);
    if (!item.etag) throw new Error(`ETag tidak tersedia untuk ${key}`);
    return item;
  } catch (e) {
    if (e instanceof BlobNotFoundError) return null;
    throw e;
  }
}
