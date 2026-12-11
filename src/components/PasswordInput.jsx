import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function PasswordInput({
  id,
  name,
  value,
  onChange,
  placeholder = '••••••••',
  required = false,
  minLength,
  autoComplete,
  visible: controlledVisible,
  onToggleVisible,
  leftIcon: LeftIcon,
  className = '',
}) {
  const [internalVisible, setInternalVisible] = useState(false);
  const isControlled = typeof controlledVisible === 'boolean';
  const visible = isControlled ? controlledVisible : internalVisible;

  const handleToggle = () => {
    if (isControlled) {
      onToggleVisible?.();
    } else {
      setInternalVisible((prev) => !prev);
    }
  };

  return (
    <div className="relative">
      {LeftIcon && (
        <LeftIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      )}
      <input
        id={id}
        name={name}
        type={visible ? 'text' : 'password'}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full rounded-xl border border-slate-200 bg-white ${
          LeftIcon ? 'pl-10' : 'pl-3.5'
        } pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${className}`}
      />
      <button
        type="button"
        onClick={handleToggle}
        aria-label={visible ? 'Sembunyikan password' : 'Lihat password'}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5 rounded-md transition"
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}
