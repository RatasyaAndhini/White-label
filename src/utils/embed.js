/**
 * Mengonversi link Canva (view/edit) menjadi URL embed untuk iframe.
 */
export function getCanvaEmbedUrl(url = '') {
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (!parsed.hostname.includes('canva.com')) return trimmed;

    // Ubah /edit menjadi /view jika ada, lalu tambahkan ?embed
    parsed.pathname = parsed.pathname.replace(/\/edit$/, '/view');
    if (!parsed.searchParams.has('embed')) {
      parsed.searchParams.set('embed', '');
    }
    return parsed.toString().replace(/embed=$/, 'embed');
  } catch {
    return trimmed;
  }
}

/**
 * Mengonversi link video Google Drive (/view atau /open?id=...) menjadi /preview untuk iframe.
 */
export function getGoogleDriveVideoEmbedUrl(url = '') {
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (!parsed.hostname.includes('drive.google.com')) return trimmed;

    // Pola /file/d/{FILE_ID}/view -> /file/d/{FILE_ID}/preview
    const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
    if (fileMatch && fileMatch[1]) {
      return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
    }

    // Pola /open?id={FILE_ID}
    const idParam = parsed.searchParams.get('id');
    if (idParam) {
      return `https://drive.google.com/file/d/${idParam}/preview`;
    }

    return trimmed.replace(/\/view(\?.*)?$/, '/preview');
  } catch {
    return trimmed;
  }
}
