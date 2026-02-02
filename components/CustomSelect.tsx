'use client'

import { Fragment, useState, useRef, useEffect } from 'react'
import { Listbox, Transition } from '@headlessui/react'
import { Check, ChevronDown } from 'lucide-react'

interface SelectOption {
  value: string
  label: string
}

interface CustomSelectProps {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  required?: boolean
  label?: string
  className?: string
}

export default function CustomSelect({
  value,
  onChange,
  options,
  placeholder = '選択してください',
  required = false,
  label,
  className = '',
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [optionsPosition, setOptionsPosition] = useState<'bottom' | 'top'>('bottom')
  const listboxRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const optionsRef = useRef<HTMLUListElement>(null)

  // 画面端での表示位置の自動調整
  useEffect(() => {
    const updatePosition = () => {
      if (isOpen && buttonRef.current && optionsRef.current) {
        const buttonRect = buttonRef.current.getBoundingClientRect()
        const optionsHeight = optionsRef.current.offsetHeight || 240 // max-h-60 = 240px
        const spaceBelow = window.innerHeight - buttonRect.bottom
        const spaceAbove = buttonRect.top

        // 下に十分なスペースがない場合、上に表示
        if (spaceBelow < optionsHeight && spaceAbove > spaceBelow) {
          setOptionsPosition('top')
        } else {
          setOptionsPosition('bottom')
        }
      }
    }

    if (isOpen) {
      updatePosition()
      window.addEventListener('scroll', updatePosition, true)
      window.addEventListener('resize', updatePosition)
      return () => {
        window.removeEventListener('scroll', updatePosition, true)
        window.removeEventListener('resize', updatePosition)
      }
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

  const selectedOption = options.find((option) => option.value === value)

  return (
    <div className={`relative ${className}`} ref={listboxRef}>
      {label && (
        <label className="block text-sm font-semibold text-[#5A4A3F] mb-2" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>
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
                <span className={`block truncate ${!selectedOption ? 'text-[#A08E7A]' : 'text-[#5A4A3F]'}`}>
                  {selectedOption ? selectedOption.label : placeholder}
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
                  className={`absolute z-50 w-full bg-white border-2 border-[#D4C4B0] rounded-xl shadow-lg max-h-60 overflow-auto focus:outline-none ${
                    optionsPosition === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
                  }`}
                  style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
                >
                  {options.map((option) => (
                    <Listbox.Option
                      key={option.value}
                      value={option.value}
                      className={({ active, selected }) =>
                        `relative cursor-pointer select-none py-4 px-4 transition-colors duration-150 ${
                          active
                            ? 'bg-[#FDF4E8] text-[#5A4A3F]'
                            : selected
                            ? 'bg-[#FFF8F0] text-[#5A4A3F]'
                            : 'text-[#5A4A3F]'
                        }`
                      }
                    >
                      {({ selected, active }) => (
                        <div className="flex items-center justify-between">
                          <span className={`block ${selected ? 'font-semibold' : 'font-normal'}`}>
                            {option.label}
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
                  ))}
                </Listbox.Options>
              </Transition>
            </>
          )
        }}
      </Listbox>
    </div>
  )
}

