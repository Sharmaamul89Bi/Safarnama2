'use client';

import { Compass } from 'lucide-react';
import { useState } from 'react';

interface SafeEditorialImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  priority?: boolean;
}

export function SafeEditorialImage({
  src,
  alt,
  className = '',
  priority = false,
}: SafeEditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex h-full w-full items-center justify-center bg-gradient-to-br from-[#F5F5F3] via-[#EAEAE6] to-[#DDDDD7] text-[#8A8984] ${className}`.trim()}
      >
        <div className="flex flex-col items-center gap-2 px-4 text-center">
          <Compass className="h-6 w-6 text-[#5E5D58]" />
          <span className="text-[11px] font-medium tracking-wide text-[#5E5D58]">
            Safarnama
          </span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`.trim()}
    />
  );
}
