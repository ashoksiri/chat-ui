'use client'

import { useState } from 'react'
  import Image from 'next/image'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { API_BASE_URL, Message, MessageAttachment } from '@/lib/api'
import { formatTime, getFileIcon, isImageFile, formatFileSize, getFileType } from '@/lib/utils'
import { Download, Eye, MoreVertical, Reply, Copy, Trash2 } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FilePreviewModal } from '../ui/filepreview'
import { FileType, HtmlFile } from '../ui/filelist'

interface MessageBubbleProps {
  message: Message
  isOwn: boolean
  showAvatar: boolean
  showTimestamp: boolean
}

export function MessageBubble({ message, isOwn, showAvatar, showTimestamp }: MessageBubbleProps) {
  const [showImagePreview, setShowImagePreview] = useState(false)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<HtmlFile| null>(null);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const handleImageClick = (imageUrl: string) => {
    setSelectedImage(imageUrl)
    setShowImagePreview(true)
  }

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(message.content)
  }

  const handleDownloadFile = (fileUrl: string, filename: string) => {
    const link = document.createElement('a')
    link.href = fileUrl
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handlePriview = (attachment: MessageAttachment) => {

    setSelectedFile({
      id: attachment.id,
        name: attachment.original_filename,
        type: getFileType(attachment.file_type),
        url: attachment.file_url.indexOf('http') > -1 ? attachment.file_url : `${API_BASE_URL}${attachment.file_url}`,
        size: attachment.file_size // in bytes
      
    })
    setShowImagePreview(true);

  }

  const renderAttachment = (attachment: any) => {
    if (isImageFile(attachment.file_type)) {
      return (
        <div className="mt-2 max-w-sm">
          <div 
            className="relative rounded-lg overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
            onClick={() => handlePriview(attachment)}
          >
            <Image
              src={ attachment.file_url.indexOf('http') > -1 ? attachment.file_url : `${API_BASE_URL}${attachment.file_url}`}
              alt={attachment.original_filename}
              width={300}
              height={200}
              className="object-cover max-h-64"
              unoptimized
            />
            <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 hover:opacity-100">
              <Eye className="w-6 h-6 text-white" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-1 truncate">
            {attachment.original_filename}
          </p>
        </div>
      )
    }

    return (
      <div className="mt-2 p-3 border rounded-lg bg-muted/50 max-w-sm">
        <div className="flex items-center space-x-3">
          <div className="text-2xl" onClick={() => handlePriview(attachment)}>
            {getFileIcon(attachment.file_type)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {attachment.original_filename}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatFileSize(attachment.file_size)}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => handleDownloadFile(attachment.file_url, attachment.original_filename)}
          >
            <Download className="h-4 w-4" />
          </Button>
          
        </div>
      </div>
    )
  }

  return (
    <>
      <div className={`flex items-end space-x-2 group ${isOwn ? 'flex-row-reverse space-x-reverse' : ''}`}>
        {/* Avatar */}
        <div className="flex-shrink-0">
          {showAvatar && !isOwn ? (
            <Avatar className="w-8 h-8">
              <AvatarImage src={message.sender.avatar_url} />
              <AvatarFallback className="text-xs">
                {getInitials(message.sender.full_name || message.sender.username)}
              </AvatarFallback>
            </Avatar>
          ) : (
            <div className="w-8 h-8" />
          )}
        </div>

        {/* Message Content */}
        <div className={`flex flex-col max-w-[70%] ${isOwn ? 'items-end' : 'items-start'}`}>
          {/* Sender name and timestamp */}
          {(showAvatar || showTimestamp) && (
            <div className={`flex items-center space-x-2 mb-1 ${isOwn ? 'flex-row-reverse space-x-reverse' : ''}`}>
              {showAvatar && !isOwn && (
                <span className="text-xs font-medium text-muted-foreground">
                  {message.sender.full_name || message.sender.username}
                </span>
              )}
              {showTimestamp && (
                <span className="text-xs text-muted-foreground">
                  {formatTime(message.created_at)}
                </span>
              )}
            </div>
          )}

          {/* Message bubble */}
          <div className={`
            message-bubble message-enter
            ${isOwn ? 'sent' : 'received'}
            ${!showAvatar && isOwn ? 'rounded-br-2xl' : ''}
            ${!showAvatar && !isOwn ? 'rounded-bl-2xl' : ''}
          `}>
            {/* Text content */}
            {message.content && (
              <p className="text-sm whitespace-pre-wrap break-words">
                {message.content}
              </p>
            )}

            {/* Attachments */}
            {message.attachments && message.attachments.length > 0 && (
              <div className="space-y-2">
                {message.attachments.map((attachment) => (
                  <div key={attachment.id}>
                    {renderAttachment(attachment)}
                  </div>
                ))}
              </div>
            )}

            {/* Message status */}
            {isOwn && (
              <div className="flex items-center justify-end mt-1 space-x-1">
                <span className="text-xs opacity-70">
                  {message.is_read ? '✓✓' : '✓'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Message actions */}
        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-6 w-6">
                <MoreVertical className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align={isOwn ? 'end' : 'start'}>
              <DropdownMenuItem onClick={handleCopyMessage} disabled={!message.content}>
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </DropdownMenuItem>
              <DropdownMenuItem disabled>
                <Reply className="mr-2 h-4 w-4" />
                Reply
              </DropdownMenuItem>
              {isOwn && (
                <DropdownMenuItem className="text-destructive" disabled>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Image preview dialog */}
      {/* <Dialog open={showImagePreview} onOpenChange={setShowImagePreview}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Image Preview</DialogTitle>
          </DialogHeader>
          {selectedImage && (
            <div className="flex justify-center">
              <Image
                src={selectedImage}
                alt="Preview"
                width={800}
                height={600}
                className="max-w-full max-h-[70vh] object-contain"
                unoptimized
              />
            </div>
          )}
        </DialogContent>
      </Dialog> */}
      {/* Preview Modal */}
            {(showImagePreview && selectedFile) && (
              <FilePreviewModal
                isOpen={!!showImagePreview}
                onClose={() => setSelectedFile(null)}
                file={selectedFile as HtmlFile}
              />
            )}
    </>
  )
}