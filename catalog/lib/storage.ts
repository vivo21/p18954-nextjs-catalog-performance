export function signUrl(imagePath: string | null): string | null {
  if (!imagePath) return null;
  return imagePath.startsWith("/") ? imagePath : "/" + imagePath;
}
