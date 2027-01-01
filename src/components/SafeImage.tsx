import { useState } from 'react';
import { Layers } from 'lucide-react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  loading = 'lazy',
  fallbackLabel,
}: SafeImageProps) {
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full bg-[#ECE8DF] text-[#263C4A] flex flex-col items-center justify-center p-6 text-center select-none"
      >
        <Layers className="w-6 h-6 stroke-[1.25] text-[#172D29]/45 mb-2" />
        <span className="font-display text-sm tracking-wide text-[#172D29]/75 line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}
