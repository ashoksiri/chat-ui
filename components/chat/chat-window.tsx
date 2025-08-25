'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useAuth } from '@/hooks/use-auth'
import { useChat } from '@/hooks/use-chat'
import { useWebSocket, useTyping } from '@/lib/websocket'
import { ChatRoom, Message } from '@/lib/api'
import { MessageBubble } from './message-bubble'
import { MessageInput } from './message-input'
import { TypingIndicator } from './typing-indicator'
import { ConnectionStatus } from './connection-status'
import { formatTime } from '@/lib/utils'
import { Menu, Phone, Video, MoreVertical, MessageCircle } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { HtmlFile } from '../ui/filelist'

interface ChatWindowProps {
  room: ChatRoom | null
  onMenuToggle: () => void
}

export function ChatWindow({ room, onMenuToggle }: ChatWindowProps) {
  const { user, token } = useAuth()
  const { 
    messages, 
    messagesLoading, 
    fetchMessages, 
    addMessage, 
    markMessagesRead,
    typingUsers,
    setTypingUser,
    setUserOnline
  } = useChat()
  
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  
  const { sendMessage, lastMessage, connectionStatus } = useWebSocket(
    room?.id || null, 
    token
  )
  
  const { startTyping, stopTyping } = useTyping(sendMessage)

  // Fetch messages when room changes
  useEffect(() => {
    if (room) {
      fetchMessages(room.id)
      markMessagesRead(room.id)
    }
  }, [room, fetchMessages, markMessagesRead])

  // Handle WebSocket messages
  useEffect(() => {
    if (!lastMessage || !room) return

    switch (lastMessage.type) {
      case 'chat_message':
        addMessage(lastMessage.message)
        // Mark as read if it's not from current user
        if (lastMessage.message.sender.id !== user?.id) {
          markMessagesRead(room.id)
        }
        break
      
      case 'typing_status':
        if (lastMessage.user_id !== user?.id) {
          setTypingUser(lastMessage.user_id, lastMessage.is_typing)
        }
        break
      
      case 'user_status_update':
        if (lastMessage.user_id !== user?.id) {
          setUserOnline(lastMessage.user_id, lastMessage.is_online)
        }
        break
    }
  }, [lastMessage, room, user?.id, addMessage, markMessagesRead, setTypingUser, setUserOnline])

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  const handleSendMessage = (content: string, messageId?: string) => {
    if (!content.trim() || !room) return

    sendMessage({
      type: 'chat_message',
      message: content,
      message_id: messageId
    })
  }

  const handleFileUpload = async (file: File) => {
    // File upload will be handled by MessageInput component
    // This is just a placeholder for the interface
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const otherParticipant = room?.other_participant
  const isOtherUserTyping = otherParticipant && typingUsers.has(otherParticipant.id)

  if (!room) {
    return (
      <div className="flex-1 flex items-center justify-center bg-muted/20">
        <div className="text-center">
          <MessageCircle className="mx-auto h-16 w-16 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium text-muted-foreground mb-2">
            Welcome to Chat
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Select a conversation from the sidebar to start messaging, or create a new chat to begin.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-card">
        <div className="flex items-center space-x-3">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={onMenuToggle}
          >
            <Menu className="h-5 w-5" />
          </Button>
          
          {otherParticipant && (
            <>
              <Avatar className="w-10 h-10">
                <AvatarImage src={otherParticipant.avatar_url} />
                <AvatarFallback>
                  {getInitials(otherParticipant.full_name || otherParticipant.username)}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-semibold truncate">
                  {otherParticipant.full_name || otherParticipant.username}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {otherParticipant.is_online ? (
                    'Online'
                  ) : (
                    `Last seen ${formatTime(otherParticipant.last_seen)}`
                  )}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <ConnectionStatus status={connectionStatus} />
          
          <Button variant="ghost" size="icon" disabled>
            <Phone className="h-5 w-5" />
          </Button>
          
          <Button variant="ghost" size="icon" disabled>
            <Video className="h-5 w-5" />
          </Button>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreVertical className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem disabled>
                View Profile
              </DropdownMenuItem>
              <DropdownMenuItem disabled>
                Clear History
              </DropdownMenuItem>
              <DropdownMenuItem disabled className="text-destructive">
                Block User
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 chat-scroll" ref={scrollAreaRef}>
        <div className="p-4 space-y-4">
          {messagesLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <MessageCircle className="mx-auto h-12 w-12 mb-4 opacity-50" />
              <p className="text-sm">No messages yet</p>
              <p className="text-xs mt-1">Send a message to start the conversation</p>
            </div>
          ) : (
            <>
              {messages.map((message, index) => {
                const prevMessage = index > 0 ? messages[index - 1] : null
                const showAvatar = !prevMessage || prevMessage.sender.id !== message.sender.id
                const showTimestamp = !prevMessage || 
                  new Date(message.created_at).getTime() - new Date(prevMessage.created_at).getTime() > 300000 // 5 minutes
                
                return (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    isOwn={message.sender.id === user?.id}
                    showAvatar={showAvatar}
                    showTimestamp={showTimestamp}
                  />
                )
              })}
              
              {isOtherUserTyping && (
                <TypingIndicator 
                  user={otherParticipant}
                  showAvatar={true}
                />
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Message Input */}
      <div className="border-t bg-card">
        <MessageInput
          onSendMessage={handleSendMessage}
          onFileUpload={handleFileUpload}
          onTypingStart={startTyping}
          onTypingStop={stopTyping}
          disabled={connectionStatus !== 'connected'}
          roomId={room.id}
        />
      </div>
    </div>
  )
}