'use client';

import { Check, ChevronDown, Search } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';

export interface CustomSelectOption<T extends string | number = string> {
  value: T;
  label: string;
  hint?: string;
}

interface CustomSelectProps<T extends string | number = string> {
  value: T;
  onChange: (value: T) => void;
  options: Array<CustomSelectOption<T>>;
  ariaLabel?: string;
  id?: string;
  prefix?: string;
  icon?: ReactNode;
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  variant?: 'inline' | 'pill' | 'field' | 'compact' | 'ghost';
  align?: 'left' | 'right';
  className?: string;
  menuClassName?: string;
  /** Optional footer slot rendered inside the floating menu (e.g. custom km input). */
  menuFooter?: (close: () => void) => ReactNode;
  /** Override visible label (e.g. when a custom value isn't in presets). */
  displayLabel?: string;
}

export function CustomSelect<T extends string | number = string>({
  value,
  onChange,
  options,
  ariaLabel,
  id,
  prefix,
  icon,
  placeholder = 'Select…',
  searchable = false,
  searchPlaceholder = 'Filter…',
  variant = 'pill',
  align = 'left',
  className = '',
  menuClassName = '',
  menuFooter,
  displayLabel,
}: CustomSelectProps<T>) {
  const autoId = useId();
  const controlId = id ?? autoId;
  const listboxId = `${controlId}-listbox`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    if (!searchable) return options;
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) => opt.label.toLowerCase().includes(q) || (opt.hint?.toLowerCase().includes(q) ?? false),
    );
  }, [options, searchable, search]);

  useEffect(() => {
    if (!open) {
      setSearch('');
      setActiveIndex(-1);
      return;
    }

    const idx = filteredOptions.findIndex((o) => o.value === value);
    setActiveIndex(idx >= 0 ? idx : 0);

    if (searchable) {
      const t = window.setTimeout(() => searchInputRef.current?.focus(), 10);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [open, searchable, value, filteredOptions.length]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const node = containerRef.current;
      if (node && !node.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  function handleSelect(nextVal: T) {
    onChange(nextVal);
    setOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % Math.max(1, filteredOptions.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + Math.max(1, filteredOptions.length)) % Math.max(1, filteredOptions.length),
      );
    } else if (e.key === 'Enter') {
      const target = filteredOptions[activeIndex];
      if (target) {
        e.preventDefault();
        handleSelect(target.value);
      }
    }
  }

  const triggerStyles: Record<NonNullable<CustomSelectProps['variant']>, string> = {
    inline:
      'h-9 gap-1.5 rounded-xl bg-[#F5F5F3] px-3 text-xs font-semibold text-[#111110] hover:bg-[#EAEAE6]',
    pill: 'h-9 gap-2 rounded-full bg-[#F5F5F3] px-4 text-xs font-medium text-[#111110] hover:bg-[#EAEAE6]',
    field:
      'h-11 w-full justify-between gap-2 rounded-2xl bg-[#F5F5F3] px-4 text-sm font-medium text-[#111110] hover:bg-[#EAEAE6]',
    compact:
      'h-10 w-full justify-between gap-2 rounded-xl bg-white px-3 text-xs font-medium text-[#111110] ring-1 ring-black/[0.08] hover:bg-[#FAFAF8]',
    ghost:
      'h-7 gap-1 rounded-lg px-2 text-xs font-semibold text-[#5E5D58] hover:bg-black/[0.05] hover:text-[#111110]',
  };

  const labelText = displayLabel ?? selectedOption?.label ?? placeholder;

  return (
    <div ref={containerRef} className={`relative ${variant === 'field' || variant === 'compact' ? 'w-full' : 'inline-block'} ${className}`}>
      <button
        id={controlId}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`inline-flex items-center transition-colors focus:outline-none focus:ring-2 focus:ring-[#111110]/15 cursor-pointer whitespace-nowrap ${
          triggerStyles[variant]
        } ${open ? 'ring-2 ring-[#111110]/15 bg-white' : ''}`}
      >
        <span className="inline-flex min-w-0 items-center gap-1.5">
          {icon ? <span className="shrink-0">{icon}</span> : null}
          {prefix ? (
            <span className="text-[11px] font-medium text-[#8A8984] shrink-0">{prefix}</span>
          ) : null}
          <span className="truncate font-semibold">{labelText}</span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-3.5 w-3.5 shrink-0 text-[#5E5D58] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#111110]' : ''
          }`}
        />
      </button>

      {open ? (
        <div
          className={`absolute z-50 mt-2 min-w-[190px] overflow-hidden rounded-2xl bg-white p-1.5 shadow-[0_18px_48px_rgba(17,17,16,0.14)] ring-1 ring-black/[0.08] ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${variant === 'field' || variant === 'compact' ? 'w-full min-w-[200px]' : ''} ${menuClassName}`}
        >
          {searchable ? (
            <div className="mb-1.5 px-1 pt-0.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8984]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={searchPlaceholder}
                  className="h-8 w-full rounded-xl bg-[#F5F5F3] pl-8 pr-3 text-xs text-[#111110] placeholder:text-[#8A8984] focus:bg-[#EAEAE6]/70 focus:outline-none"
                />
              </div>
            </div>
          ) : null}

          <ul
            id={listboxId}
            role="listbox"
            className="max-h-64 overflow-y-auto overscroll-contain space-y-0.5"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-2.5 text-center text-xs text-[#8A8984]">No matches</li>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isActive = idx === activeIndex;
                return (
                  <li key={String(opt.value)} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelect(opt.value)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#FFF1EC] font-semibold text-[#C2410C]'
                          : isActive
                            ? 'bg-[#F5F5F3] font-medium text-[#111110]'
                            : 'text-[#2A2926] hover:bg-[#F5F5F3]'
                      }`}
                    >
                      <span className="min-w-0 truncate">
                        {opt.label}
                        {opt.hint ? (
                          <span className="ml-1.5 text-[10px] font-normal text-[#8A8984]">
                            {opt.hint}
                          </span>
                        ) : null}
                      </span>
                      {isSelected ? <Check className="h-3.5 w-3.5 shrink-0 text-[#C2410C]" /> : null}
                    </button>
                  </li>
                );
              })
            )}
          </ul>

          {menuFooter ? (
            <div className="mt-1.5 border-t border-[#EAEAE6] px-1.5 pt-2 pb-1">
              {menuFooter(() => setOpen(false))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
