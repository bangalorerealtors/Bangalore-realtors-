'use client'
import { useState } from 'react'
import Image from 'next/image'

// Listing photos are hosted elsewhere, so a photo can fail to load. Show a quiet placeholder instead of a broken icon.
export default function CoverImage({
  src, alt, className = '', priority = false, sizes,
}: { src: string | null | undefined; alt: string; className?: string; priority?: boolean; sizes?: string }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return (
      <div role="img" aria-label={alt} className={`${className} flex items-center justify-center bg-sunk text-muted`}>
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
          <path d="M3 21V10l9-6 9 6v11M9 21v-6h6v6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    )
  }
  return (
    <Image
      src={src}
      alt={alt}
      width={640}
      height={480}
      sizes={sizes}
      priority={priority}
      unoptimized
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  )
}
