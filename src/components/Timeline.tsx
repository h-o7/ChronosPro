/**
 * Timeline.tsx - Sequential Asset Timeline Manager
 * 
 * This component acts as the filmstrip visualizer for loaded frames in the timeline sequence.
 * It provides:
 * - Dynamic grids rendering loaded photo sequences.
 * - Format badges (JPG, PNG, NEF, GIF etc.) detailing container extensions.
 * - Chronological and Alphabetical re-ordering buttons.
 * - Reversal tools, frame index numbering (#1, #2, etc.), and image-specific delete actions.
 * - Selection states showing file dimensions, size limits, and internal EXIF datetime markers.
 */

import React, { useState } from 'react';
import { TimelapseFrame } from '../types';
import { Trash2, AlertTriangle, Calendar, RefreshCw, FileText, GripVertical, Plus, UploadCloud, Shuffle } from 'lucide-react';

interface TimelineProps {
  /** The sequence of parsed timelapse frames */
  frames: TimelapseFrame[];
  /** Current index of the highlighted/active frame being played or edited */
  selectedFrameIndex: number | null;
  /** Select callback when user taps/clicks a specific frame item */
  onSelectFrame: (index: number) => void;
  /** Callback to delete/purge an individual frame from timeline */
  onRemoveFrame: (id: string) => void;
  /** Command to sort sequence items alphabetically */
  onSortByFilename: (direction: 'asc' | 'desc') => void;
  /** Command to sort sequence items chronologically via EXIF timestamps */
  onSortByDate: (direction: 'asc' | 'desc') => void;
  /** Command to fully reverse the loaded timeline frame indexes list */
  onReverseAll: () => void;
  /** Command to randomize/shuffle sequence items order */
  onRandomizeAll?: () => void;
  /** Callback when user manually reorders frames via drag-and-drop */
  onReorderFrames?: (newFrames: TimelapseFrame[]) => void;
  /** Callback to add new files directly dropped onto the imported assets section */
  onAddFiles?: (fileList: FileList | File[]) => void;
}

export default function Timeline({
  frames,
  selectedFrameIndex,
  onSelectFrame,
  onRemoveFrame,
  onSortByFilename,
  onSortByDate,
  onReverseAll,
  onRandomizeAll,
  onReorderFrames,
  onAddFiles,
}: TimelineProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isDraggingExternalFiles, setIsDraggingExternalFiles] = useState(false);

  // Gracefully render nothing if sequence is entirely empty
  if (frames.length === 0) return null;

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index.toString());
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    // If dropping OS files, delegate to container drop handler
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleContainerDrop(e);
      return;
    }

    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    const updatedFrames = [...frames];
    const [draggedItem] = updatedFrames.splice(draggedIndex, 1);
    updatedFrames.splice(targetIndex, 0, draggedItem);

    if (onReorderFrames) {
      onReorderFrames(updatedFrames);
    }

    // Keep active selection aligned with the moved item
    if (selectedFrameIndex === draggedIndex) {
      onSelectFrame(targetIndex);
    } else if (
      selectedFrameIndex !== null &&
      selectedFrameIndex > draggedIndex &&
      selectedFrameIndex <= targetIndex
    ) {
      onSelectFrame(selectedFrameIndex - 1);
    } else if (
      selectedFrameIndex !== null &&
      selectedFrameIndex < draggedIndex &&
      selectedFrameIndex >= targetIndex
    ) {
      onSelectFrame(selectedFrameIndex + 1);
    }

    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleContainerDragOver = (e: React.DragEvent) => {
    // Detect OS files drag
    if (
      e.dataTransfer.types &&
      (e.dataTransfer.types.includes('Files') || e.dataTransfer.types.includes('application/x-moz-file')) &&
      draggedIndex === null
    ) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      if (!isDraggingExternalFiles) {
        setIsDraggingExternalFiles(true);
      }
    }
  };

  const handleContainerDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDraggingExternalFiles(false);
    }
  };

  const handleContainerDrop = (e: React.DragEvent) => {
    if (draggedIndex !== null) return; // internal frame reorder handled by card
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      e.preventDefault();
      e.stopPropagation();
      setIsDraggingExternalFiles(false);
      if (onAddFiles) {
        onAddFiles(e.dataTransfer.files);
      }
    }
  };

  return (
    <div
      onDragOver={handleContainerDragOver}
      onDragLeave={handleContainerDragLeave}
      onDrop={handleContainerDrop}
      className="relative bg-[#0A0A0A] border border-zinc-800 rounded-2xl p-6 flex flex-col gap-4 shadow-xl font-sans"
      id="timeline-container"
    >
      {/* External file drop overlay */}
      {isDraggingExternalFiles && (
        <div className="absolute inset-0 bg-blue-950/90 backdrop-blur-md border-2 border-dashed border-blue-400 rounded-2xl flex flex-col items-center justify-center gap-3 z-30 p-6 text-center animate-in fade-in duration-150">
          <div className="p-3 bg-blue-600/30 text-blue-400 rounded-2xl ring-4 ring-blue-500/20">
            <UploadCloud className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm font-bold text-white font-sans">Drop photos here to import into timeline</p>
            <p className="text-xs text-blue-300 font-mono mt-0.5">Appends new photos directly into imported assets sequence</p>
          </div>
        </div>
      )}

      {/* Timeline Controls Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-850 pb-4">
        <div>
          <h2 className="text-xs font-bold text-zinc-300 uppercase tracking-wider font-mono flex items-center gap-2">
            Imported Assets
            <span className="px-2 py-0.5 bg-zinc-900 border border-zinc-850 text-blue-400 font-mono text-[11px] rounded-lg">
              {frames.length} total
            </span>
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Drag files from desktop to add photos, or drag cards to reorder manually
          </p>
        </div>

        {/* Sorting & drag indicator toolbar */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-950 text-blue-400 border border-zinc-850 text-[11px]" title="Drag files anywhere onto this section to add photos, or drag cards to reorder">
            <GripVertical className="w-3.5 h-3.5 text-blue-400" />
            <span>Drag &amp; Drop Ready</span>
          </div>

          <button
            onClick={() => onSortByFilename('asc')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition border border-zinc-800 cursor-pointer"
            title="Sort sequence in alphabetical order by source filename"
          >
            <FileText className="w-3.5 h-3.5 text-zinc-400" />
            Sort A-Z
          </button>
          
          <button
            onClick={() => onSortByDate('asc')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition border border-zinc-800 cursor-pointer"
            title="Sort chronologically using internal EXIF Date-Taken attributes"
          >
            <Calendar className="w-3.5 h-3.5 text-zinc-400" />
            Chronological
          </button>

          <button
            onClick={onReverseAll}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition border border-zinc-850 cursor-pointer"
            title="Reverse order of frames"
          >
            <RefreshCw className="w-3.5 h-3.5 text-zinc-400" />
            Reverse
          </button>

          {onRandomizeAll && (
            <button
              onClick={onRandomizeAll}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition border border-zinc-850 cursor-pointer"
              title="Randomize/shuffle sequence order"
            >
              <Shuffle className="w-3.5 h-3.5 text-zinc-400" />
              Randomize
            </button>
          )}
        </div>
      </div>

      {/* Grid containing thumbnail list + inline add card */}
      <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 max-h-[380px] overflow-y-auto pr-2 custom-scrollbar" id="timeline-grid">
        {frames.map((frame, index) => {
          const isSelected = selectedFrameIndex === index;
          const isDragging = draggedIndex === index;
          const isDragOver = dragOverIndex === index;

          const ext = frame.name.split('.').pop()?.toUpperCase() || 'JPG';
          const isNef = ext === 'NEF';
          
          return (
            <div
              key={frame.id}
              draggable={true}
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragEnd={handleDragEnd}
              onDrop={(e) => handleDrop(e, index)}
              onClick={() => onSelectFrame(index)}
              className={`group relative rounded-xl border cursor-grab active:cursor-grabbing overflow-hidden transition-all duration-150 p-2 select-none ${
                isDragging
                  ? 'opacity-30 border-blue-500 border-dashed scale-95 bg-zinc-900'
                  : isDragOver
                  ? 'border-blue-400 bg-blue-950/60 ring-2 ring-blue-500/80 scale-102 shadow-lg z-10'
                  : isSelected
                  ? 'border-blue-500 ring-2 ring-blue-950/85 bg-zinc-900/60'
                  : 'border-zinc-800 bg-[#060606] hover:border-zinc-700 hover:bg-zinc-900/20'
              }`}
            >
              {/* Thumbnail preview */}
              <div className="relative aspect-video rounded-lg bg-black overflow-hidden flex items-center justify-center pointer-events-none">
                {frame.status === 'ready' ? (
                  <img
                    src={frame.previewUrl}
                    alt={frame.name}
                    className="w-full h-full object-cover pointer-events-none"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                ) : frame.status === 'error' ? (
                  <div className="flex flex-col items-center justify-center text-red-450 p-2 text-center">
                    <AlertTriangle className="w-5 h-5 mb-1" />
                    <span className="text-[11px] leading-tight font-mono">Error</span>
                  </div>
                ) : (
                  <div className="animate-pulse w-full h-full bg-zinc-900 flex items-center justify-center font-mono text-[11px]">
                    <span className="text-[11px] text-zinc-400 font-mono">Loading</span>
                  </div>
                )}

                {/* Sequence Indicator badge */}
                <div className="absolute bottom-1 left-2 bg-black/70 backdrop-blur-xs px-1.5 py-0.5 rounded text-[10px] font-mono text-zinc-300">
                  #{index + 1}
                </div>

                {/* Format Tag */}
                <div className={`absolute top-1 left-2 px-1.5 py-0.5 rounded text-[9px] font-bold font-mono tracking-wider ${
                  isNef 
                    ? 'bg-amber-600/90 text-white shadow-xs' 
                    : ext === 'GIF' 
                    ? 'bg-purple-650/95 text-white' 
                    : 'bg-blue-600 text-white'
                }`}>
                  {ext}
                </div>

                {/* Drag Grip Handle visual overlay */}
                <div className="absolute top-1 right-2 p-1 rounded bg-black/60 text-zinc-400 group-hover:text-blue-400 transition opacity-60 group-hover:opacity-100">
                  <GripVertical className="w-3 h-3" />
                </div>
              </div>

              {/* Text Meta info */}
              <div className="mt-2 text-left pointer-events-none">
                <p className="text-[12px] font-bold text-zinc-100 truncate pr-4" title={frame.name}>
                  {frame.name}
                </p>
                <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono mt-1">
                  <span>
                    {frame.width && frame.height ? `${frame.width}x${frame.height}` : '...'}
                  </span>
                  <span>
                    {(frame.size / (1024 * 1024)).toFixed(1)}MB
                  </span>
                </div>
                {frame.dateTaken && (
                  <p className="text-[9px] text-zinc-400 mt-1 flex items-center gap-1 font-mono">
                    <Calendar className="w-2.5 h-2.5 flex-shrink-0 text-zinc-500" />
                    {frame.dateTaken.toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                )}
              </div>

              {/* Trash/delete action button on corner hover */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveFrame(frame.id);
                }}
                className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-1.5 rounded bg-zinc-950/90 hover:bg-red-650 text-red-400 hover:text-white transition duration-150 border border-zinc-850 cursor-pointer z-20"
                title="Remove this frame from timeline"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}

        {/* Fast inline Add Photos drop cell button */}
        <label
          htmlFor="append-images-file-input"
          className="relative aspect-video rounded-xl border-2 border-dashed border-zinc-800 hover:border-blue-500/80 bg-zinc-950/40 hover:bg-blue-950/20 transition cursor-pointer flex flex-col items-center justify-center p-3 text-center group h-full min-h-[110px]"
          title="Click to select photos or drop files directly here"
        >
          <div className="p-2 rounded-lg bg-zinc-900 group-hover:bg-blue-600/20 text-zinc-400 group-hover:text-blue-400 transition mb-1">
            <Plus className="w-4 h-4" />
          </div>
          <span className="text-[11px] font-bold font-mono text-zinc-300 group-hover:text-white">Add Photos</span>
          <span className="text-[9px] font-mono text-zinc-500 mt-0.5">or drop files here</span>
        </label>
      </div>
    </div>
  );
}

