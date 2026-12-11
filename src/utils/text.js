/**
 * Mengubah huruf pertama setiap kata menjadi huruf kapital (Title Case).
 * Contoh: "citra alam" -> "Citra Alam", "rara" -> "Rara"
 */
export function toTitleCase(str = '') {
  if (!str) return '';
  return String(str)
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) =>
      word ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase() : ''
    )
    .join(' ');
}

/**
 * Title Case ramah-ketik untuk event onChange (mempertahankan spasi di akhir saat mengetik).
 */
export function formatTitleCaseInput(str = '') {
  if (!str) return '';
  return String(str).replace(/\b\w/g, (char) => char.toUpperCase());
}
