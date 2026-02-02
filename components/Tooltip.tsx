'use client'

import { useState, useEffect } from 'react'

interface TooltipProps {
  content: string
  children: React.ReactNode
  position?: 'top' | 'bottom' | 'left' | 'right'
}

export default function Tooltip({ content, children, position = 'top' }: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [canHover, setCanHover] = useState(false)

  // ホバー可能なデバイス（PC）かどうかを判定
  useEffect(() => {
    const mediaQuery = window.matchMedia('(hover: hover)')
    setCanHover(mediaQuery.matches)

    const handleChange = (e: MediaQueryListEvent) => {
      setCanHover(e.matches)
    }

    // モバイルではツールチップを非表示にするため、ホバーできない場合はfalseにする
    mediaQuery.addEventListener('change', handleChange)
    
    return () => {
      mediaQuery.removeEventListener('change', handleChange)
    }
  }, [])

  const positionClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  }

  // ホバー可能なデバイス（PC）でのみツールチップを表示
  const handleMouseEnter = () => {
    if (canHover) {
      setIsVisible(true)
    }
  }

  const handleMouseLeave = () => {
    if (canHover) {
      setIsVisible(false)
    }
  }

  return (
    <span
      className="relative inline-block"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      title=""
    >
      <span style={{ display: 'inline-block', transform: 'translateZ(0)' }}>
        {children}
      </span>
      {isVisible && canHover && (
        <span
          className={`absolute z-[9999] px-3 py-1.5 text-xs font-medium text-white bg-[#5A4A3F] rounded-lg shadow-lg whitespace-nowrap pointer-events-none ${positionClasses[position]} hidden md:block`}
          style={{
            animation: 'fadeIn 0.2s ease-out',
            transform: 'translateZ(0)',
            willChange: 'transform',
            isolation: 'isolate',
          }}
        >
          {content}
          {/* 矢印 */}
          <span
            className={`absolute ${
              position === 'top'
                ? 'top-full left-1/2 -translate-x-1/2 border-t-[#5A4A3F] border-t-4 border-x-4 border-x-transparent'
                : position === 'bottom'
                ? 'bottom-full left-1/2 -translate-x-1/2 border-b-[#5A4A3F] border-b-4 border-x-4 border-x-transparent'
                : position === 'left'
                ? 'left-full top-1/2 -translate-y-1/2 border-l-[#5A4A3F] border-l-4 border-y-4 border-y-transparent'
                : 'right-full top-1/2 -translate-y-1/2 border-r-[#5A4A3F] border-r-4 border-y-4 border-y-transparent'
            }`}
          />
        </span>
      )}
    </span>
  )
}

