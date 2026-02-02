'use client'

import { Fragment, useState, useRef, useEffect } from 'react'
import { Listbox, Transition } from '@headlessui/react'
import { Check, ChevronDown } from 'lucide-react'
import { CATEGORIES, getCategoryConfig } from '@/constants/categories'

interface CategorySelectProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  required?: boolean
  label?: string
  className?: string
}

export default function CategorySelect({
  value,
  onChange,
  placeholder = '選択してください',
  required = false,
  label,
  className = '',
}: CategorySelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [optionsPosition, setOptionsPosition] = useState<'bottom' | 'top'>('bottom')
  const listboxRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const optionsRef = useRef<HTMLUListElement>(null)

  // 画面端での表示位置の自動調整
  useEffect(() => {
    const updatePosition = () => {
      if (isOpen && buttonRef.current) {
        const buttonRect = buttonRef.current.getBoundingClientRect()
        const spaceBelow = window.innerHeight - buttonRect.bottom
        const spaceAbove = buttonRect.top
        const minSpaceRequired = 260 // max-h-60 (240px) + margin (20px)

        // 下に十分なスペースがある場合は常に下に表示
        // 下にスペースがなく、上に十分なスペースがある場合のみ上に表示
        if (spaceBelow < minSpaceRequired && spaceAbove >= minSpaceRequired) {
          setOptionsPosition('top')
        } else {
          setOptionsPosition('bottom')
        }
      }
    }

    if (isOpen) {
      // 少し遅延させて、DOMが完全にレンダリングされた後に位置を計算
      const timeoutId = setTimeout(updatePosition, 10)
      window.addEventListener('scroll', updatePosition, true)
      window.addEventListener('resize', updatePosition)
      return () => {
        clearTimeout(timeoutId)
        window.removeEventListener('scroll', updatePosition, true)
        window.removeEventListener('resize', updatePosition)
      }
    } else {
      // 閉じた時にデフォルト位置にリセット
      setOptionsPosition('bottom')
    }
  }, [isOpen])

  // 外側クリックでクローズ
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        listboxRef.current &&
        !listboxRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }
  }, [isOpen])

  const categoryOptions = Object.values(CATEGORIES).map((cat) => ({
    value: cat.id,
    inputLabel: cat.inputLabel,
    badgeLabel: cat.badgeLabel,
  }))

  const selectedCategory = value ? getCategoryConfig(value) : null
  // 表示ラベル: 英語 / 日本語形式（アイコンを除く）
  const displayLabel = selectedCategory 
    ? selectedCategory.inputLabel.replace(/^[^\s]+\s/, '') // アイコンを除去
    : placeholder

  return (
    <div className={`relative ${className}`} ref={listboxRef}>
      {label && (
        <label
          className="block text-sm font-semibold text-[#5A4A3F] mb-2"
          style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
        >
          {label}
          {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <Listbox value={value} onChange={onChange}>
        {({ open }) => {
          // Listboxのopen状態とローカル状態を同期
          useEffect(() => {
            setIsOpen(open)
          }, [open])

          return (
            <>
              <Listbox.Button
                ref={buttonRef}
                className="relative w-full px-4 py-3.5 text-left bg-white border-2 border-[#D4C4B0] rounded-xl cursor-pointer focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 transition-all duration-200 hover:border-[#D4A574]/50"
                style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
              >
                <span
                  className={`block truncate ${
                    !selectedCategory ? 'text-[#A08E7A]' : 'text-[#5A4A3F]'
                  }`}
                  style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
                >
                  {displayLabel}
                </span>
                <span className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                  <ChevronDown
                    className={`w-5 h-5 text-[#8B7355] transition-transform duration-200 ${
                      isOpen ? 'transform rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </span>
              </Listbox.Button>

              <Transition
                as={Fragment}
                leave="transition ease-in duration-100"
                leaveFrom="opacity-100"
                leaveTo="opacity-0"
                show={open}
              >
                <Listbox.Options
                  ref={optionsRef}
                  className={`absolute z-50 w-full bg-[#FEFCF9] border-2 border-[#D4C4B0] rounded-xl shadow-lg max-h-60 overflow-auto focus:outline-none ${
                    optionsPosition === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
                  }`}
                  style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
                >
                  {categoryOptions.map((option) => {
                    const categoryConfig = getCategoryConfig(option.value)
                    const isSelected = value === option.value

                    return (
                      <Listbox.Option
                        key={option.value}
                        value={option.value}
                        className={({ active }) =>
                          `relative cursor-pointer select-none py-3 px-4 transition-colors duration-150 ${
                            active
                              ? 'bg-[#6B7F5A]/10 text-[#5A4A3F]'
                              : isSelected
                              ? 'bg-[#FFF8F0] text-[#5A4A3F]'
                              : 'text-[#5A4A3F]'
                          }`
                        }
                      >
                        {({ active, selected }) => (
                          <div className="flex items-center justify-between">
                            <span
                              className={`block ${selected ? 'font-semibold' : 'font-normal'}`}
                              style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
                            >
                              {option.inputLabel}
                            </span>
                            {selected && (
                              <Check
                                className={`w-5 h-5 text-[#D4A574] transition-opacity duration-150 ${
                                  active ? 'opacity-100' : 'opacity-70'
                                }`}
                                aria-hidden="true"
                              />
                            )}
                          </div>
                        )}
                      </Listbox.Option>
                    )
                  })}
                </Listbox.Options>
              </Transition>
            </>
          )
        }}
      </Listbox>
    </div>
  )
}

