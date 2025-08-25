"use client";

import React, { useState, useRef, useCallback, ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { debounce, getFileType } from "@/lib/utils";
import { Send, Paperclip, Image, Smile, X } from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { FileList, FileType, HtmlFile } from "../ui/filelist";

interface MessageInputProps {
  onSendMessage: (message: string, messageId?: string) => void;
  onFileUpload: (file: File) => void;
  onTypingStart: () => void;
  onTypingStop: () => void;
  disabled?: boolean;
  roomId: string;
}

export function MessageInput({
  onSendMessage,
  onFileUpload,
  onTypingStart,
  onTypingStop,
  disabled = false,
  roomId,
}: MessageInputProps) {
  const [message, setMessage] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [attachments, setAttachments] = useState<Array<File>>([]);
  const [files, setFiles] = useState<HtmlFile[]>([]);

  // Debounced typing stop function
  const debouncedTypingStop = useCallback(
    debounce(() => {
      onTypingStop();
    }, 2000),
    [onTypingStop]
  );

  const handleSubmit = async (
    e: React.FormEvent,
    attachments: HtmlFile[] = files
  ) => {
    e.preventDefault();
    if (!message.trim() || disabled) return;
    console.log(message);
    

    if (attachments.length > 0) {
      const files = attachments.map((c) => c.file);
      try {
        setIsUploading(true);
        const response = await apiClient.uploadFile(roomId, files as File[], message);
        console.log(response);
        if (response.success) {
          toast({
            title: "File uploaded",
            description: "Your file has been sent successfully.",
          });
          // The message will be added via WebSocket
          onSendMessage(message, response.data?.message.id);
          setFiles([]);
        } else {
          toast({
            title: "Upload failed",
            description: response.error || "Failed to upload file.",
            variant: "destructive",
          });
        }
      } catch (error) {
        toast({
          title: "Upload failed",
          description: "An error occurred while uploading the file.",
          variant: "destructive",
        });
      } finally {
        setIsUploading(false);
        
      }
    } else {
      onSendMessage(message);
    }

    // o
    
    setMessage("");
    onTypingStop();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setMessage(value);

    if (value.length > 0) {
      onTypingStart();
      debouncedTypingStop();
    } else {
      onTypingStop();
    }
  };

  const handleFileSelect = async (file: File) => {
    if (!file) return;

    // Validate file size (5MB limit)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: "Please select a file smaller than 5MB.",
        variant: "destructive",
      });
      return;
    }

    setAttachments(() => [...attachments, file]);

    // setIsUploading(true)

    // try {
    //   const response = await apiClient.uploadFile(roomId, file)

    //   if (response.success) {
    //     toast({
    //       title: 'File uploaded',
    //       description: 'Your file has been sent successfully.',
    //     })
    //     // The message will be added via WebSocket
    //   } else {
    //     toast({
    //       title: 'Upload failed',
    //       description: response.error || 'Failed to upload file.',
    //       variant: 'destructive',
    //     })
    //   }
    // } catch (error) {
    //   toast({
    //     title: 'Upload failed',
    //     description: 'An error occurred while uploading the file.',
    //     variant: 'destructive',
    //   })
    // } finally {
    //   setIsUploading(false)
    // }
  };

  // const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  //   const file = e.target.files?.[0];
  //   if (file) {
  //     handleFileSelect(file);
  //   }
  //   // Reset input value to allow selecting the same file again
  //   e.target.value = "";
  // };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = Array.from(e.clipboardData.items);
    const imageItem = items.find((item) => item.type.startsWith("image/"));

    if (imageItem) {
      const file = imageItem.getAsFile();
      if (file) {
        handleFileSelect(file);
      }
    }
  };

  // Helper to guess type from MIME
  // function getFileType(file: File): FileType {
  //   if (file.type.startsWith("image/")) return "img";
  //   if (file.type === "application/pdf") return "pdf";
  //   if (file.type.startsWith("audio/")) return "audio";
  //   if (file.type.startsWith("video/")) return "video";
  //   return "blob";
  // }

  // Handle upload
  const handleUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles) return;

    // Validate file size (5MB limit)
    const maxSize = 5 * 1024 * 1024;
    const isExeedsMaxSize = Array.from(selectedFiles).some(
      (x) => x.size > maxSize
    );
    if (isExeedsMaxSize) {
      toast({
        title: "File too large",
        description: "Please select a file smaller than 5MB.",
        variant: "destructive",
      });
      return;
    }

    const newFiles: HtmlFile[] = Array.from(selectedFiles).map((file) => ({
      id: `${Date.now()}-${file.name}`, // unique id
      name: file.name,
      type: getFileType(file),
      url: URL.createObjectURL(file), // blob URL for preview
      size: file.size,
      file,
    }));

    // Filter out duplicate files (based on name and size)
    const filteredNewFiles = newFiles.filter(
      (newFile) =>
        !files.some(
          (existingFile) =>
            existingFile.name === newFile.name &&
            existingFile.size === newFile.size
        )
    );

    setFiles((prev) => [...prev, ...filteredNewFiles]);

    // reset input so same file can be re-uploaded if needed
    e.target.value = "";
  };

  const handleDeleteFiles = (ids: string[]) => {
    setFiles((prev) => prev.filter((f) => !ids.includes(f.id)));
  };

  const handleDeleteAll = () => {
    setFiles([]);
  };
  return (
    <div className="relative">
      {/* Drag overlay */}
      {dragOver && (
        <div className="absolute inset-0 bg-primary/10 border-2 border-dashed border-primary rounded-lg flex items-center justify-center z-10">
          <div className="text-center">
            <Paperclip className="mx-auto h-8 w-8 text-primary mb-2" />
            <p className="text-sm font-medium text-primary">
              Drop file to upload
            </p>
          </div>
        </div>
      )}
      { files.length > 0 && <FileList
        files={files}
        loading={false}
        onDeleteFiles={handleDeleteFiles}
        onDeleteAll={handleDeleteAll}
      /> }

      <form onSubmit={handleSubmit} className="p-4">
        <div
          className="flex items-end space-x-2"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {/* File upload button */}
          <div className="flex space-x-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled || isUploading}
            >
              {isUploading ? (
                <LoadingSpinner size="sm" />
              ) : (
                <Paperclip className="h-5 w-5" />
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => {
                if (fileInputRef.current) {
                  fileInputRef.current.accept = "image/*";
                  fileInputRef.current.click();
                }
              }}
              disabled={disabled || isUploading}
            >
              <Image className="h-5 w-5" />
            </Button>
          </div>

          {/* Message input */}
          <div className="flex-1 relative">
            <Input
              value={message}
              onChange={handleInputChange}
              onPaste={handlePaste}
              placeholder={disabled ? "Connecting..." : "Type a message..."}
              disabled={disabled}
              className="pr-12"
              maxLength={1000}
            />

            {/* Emoji button (placeholder) */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8"
              disabled
            >
              <Smile className="h-4 w-4" />
            </Button>
          </div>

          {/* Send button */}
          <Button
            type="submit"
            size="icon"
            // disabled={!message.trim() || disabled || isUploading}
            className="shrink-0"
          >
            <Send className="h-5 w-5" />
          </Button>
        </div>

        {/* Character count */}
        {message.length > 800 && (
          <div className="text-xs text-muted-foreground mt-1 text-right">
            {message.length}/1000
          </div>
        )}
      </form>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        multiple={true}
        type="file"
        className="hidden"
        onChange={handleUpload}
        accept="*/*"
      />
    </div>
  );
}
