import React, { useState } from "react";

import { FilePreviewModal } from "./filepreview";
import {
  FileAudio,
  FileImage,
  FileText,
  File,
  Eye,
  Download,
  Trash2,
  Film,
} from "lucide-react";

export type FileType = "blob" | "pdf" | "img" | "audio" | "video";

export interface HtmlFile {
  id: string;
  name: string;
  type: FileType;
  url: string;
  size: number; // in bytes
  file?: File
}

// Utility: format bytes to KB/MB
export function formatFileSize(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

interface FileListProps {
  files: HtmlFile[];
  loading?: boolean;
  onDeleteFiles?: (ids: string[]) => void;
  onDeleteAll?: () => void;
}

export const FileList: React.FC<FileListProps> = ({
  files,
  loading = false,
  onDeleteFiles,
  onDeleteAll,
}) => {
  const [selected, setSelected] = useState<string[]>([]);
  const [previewFile, setPreviewFile] = useState<HtmlFile | null>(null);

  const toggleSelect = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selected.length === files.length) {
      setSelected([]);
    } else {
      setSelected(files.map((f) => f.id));
    }
  };

  const handleDeleteSelected = () => {
    if (onDeleteFiles && selected.length > 0) {
      onDeleteFiles(selected);
      setSelected([]);
    }
  };

  const handleDeleteAll = () => {
    if (confirm("Are you sure you want to delete all files?")) {
      onDeleteAll?.();
      setSelected([]);
    }
  };

  const getFileIcon = (type: HtmlFile["type"]) => {
    const base = "w-8 h-8 p-1 rounded-full";
    switch (type) {
      case "pdf":
        return <FileText className={`${base} text-red-600 bg-red-100`} />;
      case "img":
        return <FileImage className={`${base} text-blue-600 bg-blue-100`} />;
      case "audio":
        return <FileAudio className={`${base} text-green-600 bg-green-100`} />;
      case "video":
        return <Film className="w-6 h-6 text-purple-500" aria-hidden />;
      default:
        return <File className={`${base} text-gray-600 bg-gray-100`} />;
    }
  };

  const getFileTypeLabel = (type: HtmlFile["type"]) => {
    switch (type) {
      case "pdf":
        return "PDF";
      case "img":
        return "Image";
      case "audio":
        return "Audio";
      case "video":
        return "Video";
      default:
        return "File";
    }
  };

  if (loading) {
    return <p className="text-center text-gray-500">Loading files...</p>;
  }

  if (!files.length) {
    return <p className="text-center text-gray-500">No files available</p>;
  }

  return (
    <div className="space-y-6 p-4">
      {/* Header */}
      <div className="flex justify-between items-center px-2">
        <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
          <input
            type="checkbox"
            className="accent-blue-600 w-4 h-4"
            checked={selected.length === files.length && files.length > 0}
            onChange={toggleSelectAll}
          />
          Select All
        </label>
        <div className="flex gap-2">
          {selected.length > 0 && (
            <button
              onClick={handleDeleteSelected}
              className="px-3 py-1 text-sm bg-red-500 text-white rounded-md hover:bg-red-600 transition"
            >
              Delete Selected
            </button>
          )}
          {files.length > 0 && (
            <button
              onClick={handleDeleteAll}
              className="px-3 py-1 text-sm bg-gray-500 text-white rounded-md hover:bg-gray-600 transition"
            >
              Delete All
            </button>
          )}
        </div>
      </div>

      {/* File Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {files.map((file) => (
          <div
            key={file.id}
            className="relative group p-3 border border-gray-200 dark:border-gray-700 rounded-xl bg-white/80 dark:bg-gray-800/70 backdrop-blur-md shadow hover:shadow-lg transition-all duration-300 hover:scale-[1.01]"
          >
            <div className="flex justify-between items-center pb-2">
              <span className="px-2 text-xs bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-full">
                {getFileTypeLabel(file.type)}
              </span>
              {/* Check Box */}
              <input
                type="checkbox"
                checked={selected.includes(file.id)}
                onChange={(e) => {
                  e.stopPropagation();
                  toggleSelect(file.id);
                }}
                onClick={(e) => e.stopPropagation()}
                className="w-4 h-4 accent-blue-600 z-10"
              />
            </div>

            {/* File icon */}
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8">{getFileIcon(file.type)}</div>

              <div className="flex-1 max-w-[200px] sm:max-w-full ">
                {/* Truncated file name */}
                <p className="text-sm font-semibold max-w-[250px] text-gray-800 dark:text-white truncate">
                  {file.name}
                </p>
                <p className="text-xs text-gray-500">
                  {formatFileSize(file.size)}
                </p>
              </div>
            </div>

            {/* Actions (hidden until hover) */}
            <div className="absolute bottom-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => setPreviewFile(file)}
                className="text-blue-600 hover:text-blue-800"
                title="Preview"
              >
                <Eye size={18} />
              </button>
              <a
                href={file.url}
                download={file.name}
                className="text-green-600 hover:text-green-800"
                title="Download"
                onClick={(e) => e.stopPropagation()}
              >
                <Download size={18} />
              </a>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteFiles?.([file.id]);
                }}
                className="text-red-600 hover:text-red-800"
                title="Delete"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Preview Modal */}
      {previewFile && (
        <FilePreviewModal
          isOpen={!!previewFile}
          onClose={() => setPreviewFile(null)}
          file={previewFile}
        />
      )}
    </div>
  );
};
