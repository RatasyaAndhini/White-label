/**
 * Validasi format email yang ketat namun ramah pengguna:
 * - Menolak spasi, titik ganda (..), atau titik tepat sebelum/sesudah '@' (mis. "Mama Kina.@gmail.com")
 * - Memastikan domain memiliki TLD minimal 2 karakter
 */
export function validateEmail(rawEmail, isEn = false) {
  const email = String(rawEmail || '').trim();

  if (!email) {
    return {
      valid: false,
      error: isEn ? 'Email address is required.' : 'Alamat email wajib diisi.',
    };
  }

  if (/\s/.test(email)) {
    return {
      valid: false,
      error: isEn
        ? 'Email cannot contain spaces (e.g. remove spaces before "@").'
        : 'Email tidak boleh mengandung spasi (periksa spasi di dalam email).',
    };
  }

  const atParts = email.split('@');
  if (atParts.length !== 2) {
    return {
      valid: false,
      error: isEn
        ? 'Invalid email format. Must contain one "@" symbol.'
        : 'Format email tidak valid. Harus memiliki satu tanda "@".',
    };
  }

  const [localPart, domainPart] = atParts;

  if (!localPart || !domainPart) {
    return {
      valid: false,
      error: isEn
        ? 'Invalid email format before or after "@".'
        : 'Format email tidak lengkap sebelum atau sesudah "@".',
    };
  }

  if (localPart.startsWith('.') || localPart.endsWith('.')) {
    return {
      valid: false,
      error: isEn
        ? 'Email username cannot start or end with a dot (".") before "@".'
        : 'Nama email tidak boleh diawali atau diakhiri tanda titik (".") tepat sebelum "@".',
    };
  }

  if (localPart.includes('..') || domainPart.includes('..')) {
    return {
      valid: false,
      error: isEn
        ? 'Email cannot contain consecutive dots ("..").'
        : 'Email tidak boleh mengandung titik ganda ("..").',
    };
  }

  if (
    domainPart.startsWith('.') ||
    domainPart.endsWith('.') ||
    !domainPart.includes('.')
  ) {
    return {
      valid: false,
      error: isEn
        ? 'Invalid email domain (e.g. example@gmail.com).'
        : 'Domain email tidak valid (contoh yang benar: nama@gmail.com).',
    };
  }

  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
  const tld = domainPart.split('.').pop() || '';
  if (!emailRegex.test(email) || tld.length < 2) {
    return {
      valid: false,
      error: isEn
        ? 'Please enter a valid email address (e.g. parent@gmail.com).'
        : 'Masukkan alamat email yang valid (contoh: orangtua@gmail.com).',
    };
  }

  return { valid: true, error: '' };
}
