import { AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

export default function SupabaseConfigNotice() {
  if (isSupabaseConfigured) return null;

  return (
    <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Konfigurasi Supabase (.env) belum terpasang</p>
          <p className="mt-1 text-amber-800 leading-relaxed">
            Salin <code className="px-1.5 py-0.5 rounded bg-amber-100 text-xs">.env.example</code> menjadi{' '}
            <code className="px-1.5 py-0.5 rounded bg-amber-100 text-xs">.env</code> lalu isi{' '}
            <code className="px-1.5 py-0.5 rounded bg-amber-100 text-xs">VITE_SUPABASE_URL</code> dan{' '}
            <code className="px-1.5 py-0.5 rounded bg-amber-100 text-xs">VITE_SUPABASE_ANON_KEY</code>,
            kemudian jalankan <code className="px-1.5 py-0.5 rounded bg-amber-100 text-xs">supabase-schema.sql</code> di SQL Editor Supabase.
          </p>
        </div>
      </div>
    </div>
  );
}
