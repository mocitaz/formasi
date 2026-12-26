/** Dipakai server dan komponen klien. */
const PRESET = /^\/avatars\/preset-(0[1-9]|[12][0-9]|30)\.webp$/;
const UPLOAD = /^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/;

/** Alamat server lain ditolak, karena pemiliknya bisa merekam IP setiap orang yang melihat fotonya. */
export function isAllowedAvatar(url: string): boolean {
  if (PRESET.test(url) || UPLOAD.test(url)) return true;
  try {
    const { protocol, hostname, username, port } = new URL(url);
    return protocol === "https:" && hostname.endsWith(".googleusercontent.com") && !username && !port;
  } catch {
    return false;
  }
}
