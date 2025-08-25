'use client'

import { Wifi, WifiOff, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ConnectionStatusProps {
  status: 'connecting' | 'connected' | 'disconnected' | 'error'
  className?: string
}

export function ConnectionStatus({ status, className }: ConnectionStatusProps) {
  const getStatusConfig = () => {
    switch (status) {
      case 'connected':
        return {
          icon: Wifi,
          color: 'text-green-500',
          title: 'Connected'
        }
      case 'connecting':
        return {
          icon: Loader2,
          color: 'text-yellow-500',
          title: 'Connecting...',
          animate: true
        }
      case 'error':
        return {
          icon: WifiOff,
          color: 'text-red-500',
          title: 'Connection error'
        }
      case 'disconnected':
      default:
        return {
          icon: WifiOff,
          color: 'text-gray-500',
          title: 'Disconnected'
        }
    }
  }

  const config = getStatusConfig()
  const Icon = config.icon

  return (
    <div className={cn('flex items-center', className)} title={config.title}>
      <Icon 
        className={cn(
          'h-4 w-4',
          config.color,
          config.animate && 'animate-spin'
        )} 
      />
    </div>
  )
}