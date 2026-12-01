import {
  BookOpen,
  Calendar,
  ClipboardCheck,
  FileSpreadsheet,
  Globe,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  Users,
} from 'lucide-react';

const ICON_MAP = {
  LayoutDashboard,
  BookOpen,
  Calendar,
  ClipboardCheck,
  FileSpreadsheet,
  Users,
  Globe,
  Megaphone,
  GraduationCap,
};

export default function FeatureIcon({ name, className = 'w-4 h-4', style }) {
  const Icon = ICON_MAP[name] || BookOpen;
  return <Icon className={className} style={style} />;
}
