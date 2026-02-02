'use client'

import { Fragment, useEffect } from 'react'
import { Transition } from '@headlessui/react'
import { CheckCircle, XCircle, Info, AlertCircle, X } from 'lucide-react'

export type AlertType = 'success' | 'error' | 'info' | 'warning'

interface AlertToastProps {
  isOpen: boolean
  onClose: () => void
  type: AlertType
  title: string
  message?: string
  duration?: number
}

const alertConfig = {
  success: {
    icon: CheckCircle,
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    iconColor: 'text-green-600',
    titleColor: 'text-green-800',
    messageColor: 'text-green-700',
  },
  error: {
    icon: XCircle,
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    iconColor: 'text-red-600',
    titleColor: 'text-red-800',
    messageColor: 'text-red-700',
  },
  info: {
    icon: Info,
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    iconColor: 'text-blue-600',
    titleColor: 'text-blue-800',
    messageColor: 'text-blue-700',
  },
  warning: {
    icon: AlertCircle,
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200',
    iconColor: 'text-orange-600',
    titleColor: 'text-orange-800',
    messageColor: 'text-orange-700',
  },
}

export default function AlertToast({
  isOpen,
  onClose,
  type,
  title,
  message,
  duration = 5000,
}: AlertToastProps) {
  const config = alertConfig[type]
  const Icon = config.icon

  useEffect(() => {
    if (isOpen && duration > 0) {
      const timer = setTimeout(() => {
        onClose()
      }, duration)
      return () => clearTimeout(timer)
    }
  }, [isOpen, duration, onClose])

  return (
    <Transition
      show={isOpen}
      as={Fragment}
      enter="transform ease-out duration-300 transition"
      enterFrom="translate-y-2 opacity-0 sm:translate-y-0 sm:translate-x-2"
      enterTo="translate-y-0 opacity-100 sm:translate-x-0"
      leave="transition ease-in duration-100"
      leaveFrom="opacity-100"
      leaveTo="opacity-0"
    >
      <div className="pointer-events-none fixed inset-0 z-50 flex items-end px-4 py-6 sm:items-start sm:p-6">
        <div className="pointer-events-auto w-full max-w-sm overflow-hidden rounded-lg shadow-lg ring-1 ring-black ring-opacity-5">
          <div className={`p-4 ${config.bgColor} border-l-4 ${config.borderColor}`}>
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <Icon className={`h-5 w-5 ${config.iconColor}`} />
              </div>
              <div className="ml-3 w-0 flex-1 pt-0.5">
                <p className={`text-sm font-semibold ${config.titleColor}`}>{title}</p>
                {message && (
                  <p className={`mt-1 text-sm ${config.messageColor}`}>{message}</p>
                )}
              </div>
              <div className="ml-4 flex flex-shrink-0">
                <button
                  type="button"
                  className={`inline-flex rounded-md ${config.bgColor} ${config.titleColor} focus:outline-none focus:ring-2 focus:ring-offset-2 hover:opacity-70 transition-opacity`}
                  onClick={onClose}
                >
                  <span className="sr-only">閉じる</span>
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  )
}

