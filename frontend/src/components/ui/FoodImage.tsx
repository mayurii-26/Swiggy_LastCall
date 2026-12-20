import { useState } from 'react'
import { Utensils } from 'lucide-react'

export function FoodImage({
  src,
  alt,
  className = '',
}: {
  src: string
  alt: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#F3F0EB] text-[#A8A095] ${className}`}
        aria-label={alt}
      >
        <Utensils className="h-7 w-7 stroke-[1.5]" />
      </div>
    )
  }

  return (
    <div className={`relative overflow-hidden bg-[#F3F0EB] ${className}`}>
      {!loaded && <div className="absolute inset-0 animate-pulse bg-[#EAE5DD]" />}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  )
}
