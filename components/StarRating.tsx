'use client'

import { useState } from 'react'
import { Star } from 'lucide-react'

interface StarRatingProps {
  rating: number
  onRatingChange: (rating: number) => void
  disabled?: boolean
}

export default function StarRating({ rating, onRatingChange, disabled = false }: StarRatingProps) {
  const [hoveredRating, setHoveredRating] = useState<number | null>(null)

  const handleStarClick = (starIndex: number) => {
    if (disabled) return
    const newRating = starIndex + 1
    onRatingChange(newRating === rating ? 0 : newRating) // 同じ星をクリックしたら0にリセット
  }

  const handleStarHover = (starIndex: number) => {
    if (disabled) return
    setHoveredRating(starIndex + 1)
  }

  const handleMouseLeave = () => {
    if (disabled) return
    setHoveredRating(null)
  }

  const displayRating = hoveredRating !== null ? hoveredRating : rating

  return (
    <div className="flex items-center gap-1" onMouseLeave={handleMouseLeave}>
      {[0, 1, 2, 3, 4].map((index) => {
        const isFilled = index < displayRating
        return (
          <button
            key={index}
            type="button"
            onClick={() => handleStarClick(index)}
            onMouseEnter={() => handleStarHover(index)}
            disabled={disabled}
            className={`transition-all duration-200 ${
              disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:scale-125 active:scale-110'
            }`}
            aria-label={`${index + 1}つ星`}
          >
            <Star
              className={`w-6 h-6 ${
                isFilled
                  ? 'fill-[#D4A574] text-[#D4A574]'
                  : 'fill-[#D4C4B0] text-[#D4C4B0]'
              } transition-all duration-200`}
            />
          </button>
        )
      })}
      <span className="ml-2 text-sm text-[#8B7355] font-medium">{rating}/5</span>
    </div>
  )
}

