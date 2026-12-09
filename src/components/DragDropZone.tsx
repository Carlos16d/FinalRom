import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { useApp } from './AppContext';

export interface DroppedFolder {
  name: string;
  files: File[];
}

interface DragDropZoneProps {
  hintText: string;
  onFilesDropped?: (files: File[]) => void;
  onFolderDropped?: (folder: DroppedFolder) => void;
  compact?: boolean;
  className?: string;
  children: React.ReactNode;
}

async function collectEntryFiles(entry: FileSystemEntry, prefix = ''): Promise<File[]> {
  if (entry.isFile) {
    const fileEntry = entry as FileSystemFileEntry;
    return new Promise((resolve) => {
      fileEntry.file(
        (file) => {
          const relPath = prefix ? `${prefix}/${file.name}` : file.name;
          Object.defineProperty(file, 'webkitRelativePath', {
            value: relPath,
            configurable: true,
          });
          resolve([file]);
        },
        () => resolve([]),
      );
    });
  }
  if (entry.isDirectory) {
    const dirEntry = entry as FileSystemDirectoryEntry;
    const reader = dirEntry.createReader();
    const allEntries: FileSystemEntry[] = [];
    const readBatch = (): Promise<FileSystemEntry[]> =>
      new Promise((resolve) => reader.readEntries(resolve, () => resolve([])));
    while (true) {
      const batch = await readBatch();
      if (batch.length === 0) break;
      allEntries.push(...batch);
    }
    const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
    const nested = await Promise.all(allEntries.map((child) => collectEntryFiles(child, nextPrefix)));
    return nested.flat();
  }
  return [];
}

export const DragDropZone: React.FC<DragDropZoneProps> = ({
  hintText,
  onFilesDropped,
  onFolderDropped,
  compact = false,
  className = '',
  children,
}) => {
  const { t } = useApp();
  const [isDragging, setIsDragging] = useState(false);
  const depthRef = useRef(0);

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    depthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    depthRef.current = Math.max(0, depthRef.current - 1);
    if (depthRef.current === 0) setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    depthRef.current = 0;
    setIsDragging(false);

    if (onFolderDropped && e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      for (let i = 0; i < e.dataTransfer.items.length; i++) {
        const item = e.dataTransfer.items[i];
        const entry = item.webkitGetAsEntry?.();
        if (entry && entry.isDirectory) {
          const files = await collectEntryFiles(entry);
          onFolderDropped({ name: entry.name, files });
          return;
        }
      }
      // Dropped regular file(s) instead of folder
      onFolderDropped({ name: '', files: Array.from(e.dataTransfer.files) });
      return;
    }

    if (onFilesDropped) {
      if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
        const collected: File[] = [];
        let hasDir = false;
        for (let i = 0; i < e.dataTransfer.items.length; i++) {
          const entry = e.dataTransfer.items[i].webkitGetAsEntry?.();
          if (entry?.isDirectory) {
            hasDir = true;
            collected.push(...(await collectEntryFiles(entry)));
          }
        }
        if (hasDir && collected.length > 0) {
          onFilesDropped(collected);
          return;
        }
      }
      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) {
        onFilesDropped(files);
      }
    }
  };

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative ${className}`}
    >
      {children}

      {isDragging && (
        <div
          style={{
            background: 'color-mix(in srgb, var(--md-primary-container) 55%, transparent)',
          }}
          className="absolute inset-0 z-30 flex items-center justify-center rounded-2xl p-3 backdrop-blur-md transition-opacity"
        >
          <div
            style={{
              background: 'var(--glass-bg-elevated)',
              borderColor: 'var(--md-primary)',
              boxShadow: 'inset 0 1px 0 0 var(--glass-specular), var(--glass-shadow)',
            }}
            className={`flex items-center justify-center border backdrop-blur-2xl ${
              compact ? 'gap-2 rounded-2xl px-4 py-3' : 'flex-col gap-3 rounded-3xl px-8 py-6 text-center'
            }`}
          >
            <Upload
              style={{ color: 'var(--md-primary)' }}
              className={compact ? 'h-6 w-6 shrink-0' : 'h-14 w-14'}
            />
            <div>
              <p className={compact ? 'text-sm font-semibold' : 'text-base font-bold'}>
                {hintText}
              </p>
              {!compact && (
                <p style={{ color: 'var(--md-on-surface-variant)' }} className="mt-1 text-xs">
                  {t('dragDropSubtext')}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
