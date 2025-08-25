import React, { useEffect } from "react";
import { X } from "lucide-react";
import { formatFileSize, HtmlFile } from "./filelist";
import dynamic from 'next/dynamic';

interface FilePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  file: HtmlFile;
}

// Dynamically import the PDF viewer and disable SSR
const PdfViewer = dynamic(() => import('../ui/pdfview'), {
  ssr: false,  // This ensures the PDF viewer is only loaded on the client side
});

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({
  isOpen,
  onClose,
  file,
}) => {
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-opacity-30 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-3xl w-full p-6 relative animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white transition z-10"
          aria-label="Close preview"
        >
          <X className="w-6 h-6" />
        </button>

        {/* File preview */}
        <div className="mb-4 overflow-hidden">
          {file.type === "img" && (
            <img
              src={file.url}
              alt={file.name}
              className="max-h-[70vh] mx-auto rounded-lg shadow-md transition-transform duration-300 transform hover:scale-110"
            />
          )}
          {file.type === "pdf" && (
            // <iframe
            //   src={file.url}
            //   className="w-full h-[70vh] border-2 border-gray-300 rounded-lg shadow-md"
            //   title={file.name}
            // />
           <PdfViewer url={file.url}/>
          )}
          {file.type === "audio" && (
            <audio controls className="w-full">
              <source src={file.url} />
              Your browser does not support audio playback.
            </audio>
          )}
          {file.type === "video" && (
            <video controls className="w-full max-h-[70vh] rounded-lg shadow-md">
              <source src={file.url} />
              Your browser does not support video playback.
            </video>
          )}
          {file.type === "blob" && (
            <div className="p-4 border rounded text-sm text-gray-600">
              <p>Blob file cannot be previewed. You can download it below.</p>
            </div>
          )}
        </div>

        {/* File details */}
        <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
          <p>
            <strong>Name:</strong> {file.name}
          </p>
          <p>
            <strong>Type:</strong> {file.type}
          </p>
          <p>
            <strong>Size:</strong> {formatFileSize(file.size)}
          </p>
        </div>

        {/* Download Button */}
        <div className="mt-6 flex justify-center">
          <a
            href={file.url}
            download={file.name}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition transform hover:scale-105"
          >
            Download
          </a>
        </div>
      </div>
    </div>
  );
};
