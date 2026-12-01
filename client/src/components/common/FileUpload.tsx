import React, { useRef, useState, useCallback } from 'react';
import { Upload, X, FileText } from 'lucide-react';

interface FileUploadProps {
  label?: string;
  accept?: string;
  onChange: (file: File | null) => void;
  currentFile?: string;
  onRemove?: () => void;
}

const FileUpload: React.FC<FileUploadProps> = ({
  label,
  accept = '.pdf,.doc,.docx',
  onChange,
  currentFile,
  onRemove,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFileChange = (file: File | null) => {
    if (file) {
      setFileName(file.name);
      onChange(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    handleFileChange(file);
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0] || null;
      handleFileChange(file);
    },
    [onChange]
  );

  const handleRemove = () => {
    setFileName(null);
    if (inputRef.current) inputRef.current.value = '';
    onChange(null);
    if (onRemove) onRemove();
  };

  const displayFile = fileName || (currentFile ? currentFile.split('/').pop() : null);

  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          {label}
        </label>
      )}

      {displayFile ? (
        <div className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
          <FileText className="w-5 h-5 text-primary-500 flex-shrink-0" />
          <span className="text-sm text-gray-700 dark:text-gray-300 truncate flex-1">
            {displayFile}
          </span>
          <button
            type="button"
            onClick={handleRemove}
            className="p-1 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`
            flex flex-col items-center justify-center p-6 rounded-xl border-2 border-dashed
            cursor-pointer transition-all duration-200
            ${
              isDragging
                ? 'border-primary-400 bg-primary-50 dark:bg-primary-900/10'
                : 'border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700 bg-gray-50 dark:bg-gray-800/50'
            }
          `}
        >
          <Upload className={`w-8 h-8 mb-2 ${isDragging ? 'text-primary-500' : 'text-gray-400 dark:text-gray-500'}`} />
          <p className="text-sm text-gray-600 dark:text-gray-400">
            <span className="font-medium text-primary-600 dark:text-primary-400">Chọn tệp</span> hoặc kéo thả vào đây
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            {accept.replace(/\./g, '').toUpperCase().replace(/,/g, ', ')}
          </p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleInputChange}
        className="hidden"
      />
    </div>
  );
};

export default FileUpload;
