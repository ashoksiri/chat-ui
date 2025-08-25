'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useChat } from '@/hooks/use-chat'
import { useToast } from '@/hooks/use-toast'
import { User, ChatRoom } from '@/lib/api'
import { Search, UserPlus } from 'lucide-react'
import { LoadingSpinner } from '@/components/ui/loading-spinner'
import { debounce } from '@/lib/utils'

interface NewChatDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onRoomCreated: (room: ChatRoom) => void
}

export function NewChatDialog({ open, onOpenChange, onRoomCreated }: NewChatDialogProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<User[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const { searchUsers, createRoom } = useChat()
  const { toast } = useToast()

  // Debounced search function
  const debouncedSearch = debounce(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([])
      setIsSearching(false)
      return
    }

    setIsSearching(true)
    try {
      const results = await searchUsers(query)
      console.log(results);
      setSearchResults(results)
    } catch (error) {
      console.error('Search error:', error)
      toast({
        title: 'Search failed',
        description: 'Failed to search for users. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setIsSearching(false)
    }
  }, 3000)

  useEffect(() => {
    debouncedSearch(searchQuery)
  }, [searchQuery])

  const handleCreateChat = async (user: User) => {
    setIsCreating(true)
    
    try {
      const room = await createRoom(user.id)
      if (room) {
        onRoomCreated(room)
        onOpenChange(false)
        setSearchQuery('')
        setSearchResults([])
        toast({
          title: 'Chat created',
          description: `Started a new conversation with ${user.full_name || user.username}.`,
        })
      }
    } catch (error) {
      toast({
        title: 'Failed to create chat',
        description: 'Could not start a new conversation. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setIsCreating(false)
    }
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setSearchQuery('')
      setSearchResults([])
    }
    onOpenChange(newOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Start New Chat</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Search input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search for users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              autoFocus
            />
          </div>

          {/* Search results */}
          <ScrollArea className="h-64">
            {isSearching ? (
              <div className="flex items-center justify-center py-8">
                <LoadingSpinner size="sm" className="mr-2" />
                <span className="text-sm text-muted-foreground">Searching...</span>
              </div>
            ) : searchQuery && searchResults.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <UserPlus className="mx-auto h-12 w-12 mb-4 opacity-50" />
                <p className="text-sm">No users found</p>
                <p className="text-xs mt-1">Try a different search term</p>
              </div>
            ) : searchResults.length > 0 ? (
              <div className="space-y-2">
                {searchResults.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-accent transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <Avatar className="w-10 h-10">
                          <AvatarImage src={user.avatar_url} />
                          <AvatarFallback>
                            {getInitials(user.full_name || user.username)}
                          </AvatarFallback>
                        </Avatar>
                        <div className={`
                          absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background
                          ${user.is_online ? 'bg-green-500' : 'bg-gray-400'}
                        `} />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {user.full_name || user.username}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          @{user.username}
                        </p>
                      </div>
                    </div>
                    
                    <Button
                      size="sm"
                      onClick={() => handleCreateChat(user)}
                      disabled={isCreating}
                    >
                      {isCreating ? (
                        <LoadingSpinner size="sm" />
                      ) : (
                        'Chat'
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Search className="mx-auto h-12 w-12 mb-4 opacity-50" />
                <p className="text-sm">Search for users to start chatting</p>
                <p className="text-xs mt-1">Enter a username or name to find people</p>
              </div>
            )}
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  )
}