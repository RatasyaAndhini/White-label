import {
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  Megaphone,
  Users,
} from 'lucide-react';

const ICON_MAP = {
  Megaphone,
  ClipboardCheck,
  Users,
  GraduationCap,
  BookOpen,
};

export default function FeatureIcon({ name, className = 'w-4 h-4', style }) {
  const Icon = ICON_MAP[name] || BookOpen;
  return <Icon className={className} style={style} />;
}
