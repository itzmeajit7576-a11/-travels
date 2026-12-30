import { ArrowUpRight, Compass } from 'lucide-react';
import { useState } from 'react';
import type { DestinationInfo } from '../types';

interface DestinationCardProps {
  destination: DestinationInfo;
  onSelect: (dest: DestinationInfo) => void;
  variant?: 'default' | 'featured';
}

export function DestinationCard({ destination, onSelect, variant = 'default' }: DestinationCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(destination.image) && !imgFailed;

  return (
    <article
      onClick={() => onSelect(destination)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(destination);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`View ${destination.name}, ${destination.country}`}
      className={`group relative overflow-hidden rounded-xl bg-white border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
        variant === 'featured' ? 'h-full' : ''
      }`}
    >
      <div
        className={`relative w-full overflow-hidden ${
          variant === 'featured' ? 'aspect-[4/3] lg:aspect-auto lg:flex-1 lg:min-h-[300px]' : 'aspect-[4/3]'
        }`}
      >
        {showImage ? (
          <img
            src={destination.image}
            alt={`${destination.name}, ${destination.country}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div
            className="w-full h-full relative flex flex-col justify-between p-5"
            style={{
              background: `linear-gradient(135deg, ${destination.artPalette.from} 0%, ${destination.artPalette.via} 55%, ${destination.artPalette.to} 100%)`,
            }}
          >
            {/* Subtle topographic contour SVG */}
            <svg
              aria-hidden="true"
              className="absolute inset-0 w-full h-full opacity-20"
              viewBox="0 0 400 300"
              preserveAspectRatio="none"
            >
              <path
                d="M-20 220 C80 150, 180 260, 290 160 C350 110, 390 130, 420 90"
                fill="none"
                stroke="white"
                strokeWidth="1.2"
              />
              <path
                d="M-20 175 C90 100, 175 215, 300 120 C350 75, 390 95, 420 60"
                fill="none"
                stroke="white"
                strokeWidth="1"
              />
              <path
                d="M-20 265 C100 200, 195 290, 320 200 C360 170, 395 180, 420 150"
                fill="none"
                stroke="white"
                strokeWidth="1"
              />
              <circle cx="320" cy="70" r="46" fill="none" stroke="white" strokeWidth="0.9" opacity="0.6" />
              <circle cx="320" cy="70" r="24" fill="none" stroke="white" strokeWidth="0.7" opacity="0.5" />
            </svg>
            <div className="relative flex items-center justify-between text-white/85 text-xs font-mono tracking-wide">
              <span>{destination.coords}</span>
              <Compass className="w-4 h-4 opacity-80" />
            </div>
            <div className="relative text-white">
              <div className="font-display text-2xl font-bold tracking-tight leading-tight">
                {destination.name}
              </div>
              <div className="text-xs text-white/85 mt-1">{destination.region}</div>
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1B2C]/75 via-[#0A1B2C]/15 to-transparent" />
        <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-2 text-white">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold leading-snug truncate">
              {destination.name}
            </h3>
            <p className="text-xs text-slate-200 truncate">
              {destination.region} · {destination.country}
            </p>
          </div>
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/20 backdrop-blur-sm group-hover:bg-[#FF9F43] transition-colors shrink-0">
            <ArrowUpRight className="w-4 h-4 text-white" />
          </span>
        </div>
      </div>

      <div className="p-4 flex flex-col gap-2">
        <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">{destination.tagline}</p>
        <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-slate-500 pt-1 border-t border-slate-100 tabular-nums">
          <span>{destination.bestTime}</span>
          <span aria-hidden="true">·</span>
          <span>{destination.idealDays}</span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-[#102A43]">{destination.estimatedBudgetInr}</span>
        </div>
      </div>
    </article>
  );
}
