export default function SchoolLogo({
  logoUrl,
  schoolName = 'Sekolah',
  themeColor = '#4f46e5',
  size = 'md',
}) {
  const sizeClasses = {
    xs: 'w-7 h-7 text-xs rounded-md',
    sm: 'w-9 h-9 text-sm rounded-lg',
    md: 'w-11 h-11 text-base rounded-xl',
    lg: 'w-14 h-14 text-lg rounded-2xl',
  };

  const initials = (schoolName || 'S')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || '')
    .join('');

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`Logo ${schoolName}`}
        className={`${sizeClasses[size] || sizeClasses.md} object-cover border border-slate-200 bg-white shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizeClasses[size] || sizeClasses.md} flex items-center justify-center font-bold text-white shadow-sm shrink-0`}
      style={{ backgroundColor: themeColor || '#4f46e5' }}
    >
      {initials || 'S'}
    </div>
  );
}
