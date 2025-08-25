'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useAuth } from '@/hooks/use-auth'
import { useChat } from '@/hooks/use-chat'
import { useTheme } from 'next-themes'
import { ChatRoom, User } from '@/lib/api'
import { formatTime } from '@/lib/utils'
import { 
  Search, 
  Plus, 
  Settings, 
  Moon, 
  Sun, 
  LogOut,
  MessageCircle,
  X
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { NewChatDialog } from './new-chat-dialog'

interface ChatSidebarProps {
  selectedRoom: ChatRoom | null
  onRoomSelect: (room: ChatRoom) => void
  onClose: () => void
}

export function ChatSidebar({ selectedRoom, onRoomSelect, onClose }: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [showNewChatDialog, setShowNewChatDialog] = useState(false)
  const { user, logout } = useAuth()
  const { rooms, loading, onlineUsers } = useChat()
  const { theme, setTheme } = useTheme()

  const filteredRooms = rooms.filter(room => {
    if (!searchQuery) return true
    const otherParticipant = room.other_participant
    if (!otherParticipant) return false
    
    return (
      otherParticipant.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      otherParticipant.full_name.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })

  const handleLogout = async () => {
    await logout()
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <div className="flex flex-col h-full bg-card border-r">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <Avatar className="w-8 h-8">
              <AvatarImage src={user?.avatar_url} />
              <AvatarFallback className="text-xs">
                {user ? getInitials(user.full_name || user.username) : 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {user?.full_name || user?.username}
              </p>
              <p className="text-xs text-muted-foreground">Online</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 lg:hidden"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Settings className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                  {theme === 'dark' ? (
                    <>
                      <Sun className="mr-2 h-4 w-4" />
                      Light mode
                    </>
                  ) : (
                    <>
                      <Moon className="mr-2 h-4 w-4" />
                      Dark mode
                    </>
                  )}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Search and New Chat */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          
          <Button 
            onClick={() => setShowNewChatDialog(true)}
            className="w-full"
            size="sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            New Chat
          </Button>
        </div>
      </div>

      {/* Chat List */}
      <ScrollArea className="flex-1">
        <div className="p-2">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            </div>
          ) : filteredRooms.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <MessageCircle className="mx-auto h-12 w-12 mb-4 opacity-50" />
              <p className="text-sm">
                {searchQuery ? 'No conversations found' : 'No conversations yet'}
              </p>
              <p className="text-xs mt-1">
                {searchQuery ? 'Try a different search term' : 'Start a new chat to begin messaging'}
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {filteredRooms.map((room) => {
                const otherParticipant = room.other_participant
                const isSelected = selectedRoom?.id === room.id
                const isOnline = otherParticipant ? onlineUsers.has(otherParticipant.id) : false
                
                return (
                  <button
                    key={room.id}
                    onClick={() => onRoomSelect(room)}
                    className={`
                      w-full p-3 rounded-lg text-left transition-colors hover:bg-accent
                      ${isSelected ? 'bg-accent' : ''}
                    `}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <Avatar className="w-10 h-10">
                          <AvatarImage src={otherParticipant?.avatar_url} />
                          <AvatarFallback>
                            {otherParticipant ? getInitials(otherParticipant.full_name || otherParticipant.username) : '?'}
                          </AvatarFallback>
                        </Avatar>
                        <div className={`
                          absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background
                          ${isOnline ? 'bg-green-500' : 'bg-gray-400'}
                        `} />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium truncate">
                            {otherParticipant?.full_name || otherParticipant?.username || 'Unknown User'}
                          </p>
                          {room.last_message && (
                            <span className="text-xs text-muted-foreground">
                              {formatTime(room.last_message.created_at)}
                            </span>
                          )}
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-muted-foreground truncate">
                            {room.last_message ? (
                              room.last_message.message_type === 'text' 
                                ? room.last_message.content 
                                : `📎 ${room.last_message.message_type === 'image' ? 'Image' : 'File'}`
                            ) : (
                              'No messages yet'
                            )}
                          </p>
                          {room.unread_count > 0 && (
                            <span className="bg-primary text-primary-foreground text-xs rounded-full px-2 py-0.5 min-w-[1.25rem] text-center">
                              {room.unread_count > 99 ? '99+' : room.unread_count}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* New Chat Dialog */}
      <NewChatDialog 
        open={showNewChatDialog}
        onOpenChange={setShowNewChatDialog}
        onRoomCreated={onRoomSelect}
      />
    </div>
  )
}