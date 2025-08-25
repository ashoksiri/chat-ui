'use client'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { User } from '@/lib/api'

interface TypingIndicatorProps {
  user?: User
  showAvatar?: boolean
}

export function TypingIndicator({ user, showAvatar = true }: TypingIndicatorProps) {
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <div className="flex items-end space-x-2 animate-fade-in">
      {/* Avatar */}
      <div className="flex-shrink-0">
        {showAvatar && user ? (
          <Avatar className="w-8 h-8">
            <AvatarImage src={user.avatar_url} />
            <AvatarFallback className="text-xs">
              {getInitials(user.full_name || user.username)}
            </AvatarFallback>
          </Avatar>
        ) : (
          <div className="w-8 h-8" />
        )}
      </div>

      {/* Typing bubble */}
      <div className="message-bubble received">
        <div className="typing-indicator">
          <div className="typing-dot" />
          <div className="typing-dot" />
          <div className="typing-dot" />
        </div>
      </div>
    </div>
  )
}