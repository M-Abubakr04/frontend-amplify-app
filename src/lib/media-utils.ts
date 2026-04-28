/**
 * Video embed URL helpers.
 */

/** Extract a YouTube or Vimeo embed URL from a platform type and source URL. */
export function getEmbedUrl(
  videoType: string | null,
  videoSource: string | null,
): string | null {
  if (!videoType || !videoSource?.trim()) return null;
  if (videoType === "youtube") {
    const match =
      videoSource.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/) ||
      videoSource.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
    if (match) return `https://www.youtube.com/embed/${match[1]}`;
  }
  if (videoType === "vimeo") {
    const match = videoSource.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (match) return `https://player.vimeo.com/video/${match[1]}`;
  }
  return null;
}
