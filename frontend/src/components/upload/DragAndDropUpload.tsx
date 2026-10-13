import { useCallback, useRef, useState } from 'react';
import { UploadCloud, FileText, X } from 'lucide-react';

interface DragAndDropUploadProps {
  accept?: string;
  maxSizeMb?: number;
  onFileSelected: (file: File) => void;
  uploadProgress?: number | null;
  selectedFile?: File | null;
  onClear?: () => void;
  error?: string;
}

export function DragAndDropUpload({
  accept = '.pdf',
  maxSizeMb = 5,
  onFileSelected,
  uploadProgress,
  selectedFile,
  onClear,
  error,
}: DragAndDropUploadProps) {
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      const file = files?.[0];
      if (!file) return;
      if (file.size > maxSizeMb * 1024 * 1024) return;
      onFileSelected(file);
    },
    [maxSizeMb, onFileSelected],
  );

  if (selectedFile) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-border bg-canvas p-4">
        <div className="flex items-center gap-3">
          <FileText className="h-5 w-5 text-accent" />
          <div>
            <p className="text-sm font-medium">{selectedFile.name}</p>
            <p className="text-xs text-muted">{(selectedFile.size / 1024).toFixed(0)} KB</p>
          </div>
        </div>
        {typeof uploadProgress === 'number' && uploadProgress < 100 ? (
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-border">
            <div className="h-full bg-accent transition-all" style={{ width: `${uploadProgress}%` }} />
          </div>
        ) : (
          onClear && (
            <button onClick={onClear} aria-label="Remove file" className="text-muted hover:text-alert">
              <X className="h-4 w-4" />
            </button>
          )
        )}
      </div>
    );
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
          dragOver ? 'border-accent bg-accent-soft' : 'border-border bg-canvas hover:border-accent/60'
        }`}
      >
        <UploadCloud className="h-8 w-8 text-accent" />
        <p className="text-sm font-medium">Drag and drop a PDF, or click to browse</p>
        <p className="text-xs text-muted">Max {maxSizeMb}MB · PDF only</p>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>
      {error && <p className="mt-2 text-xs text-alert">{error}</p>}
    </div>
  );
}
