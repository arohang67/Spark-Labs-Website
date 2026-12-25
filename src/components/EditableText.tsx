import React, { useState } from 'react';
import { Pencil, Check } from 'lucide-react';
import { useSpark } from '../context/SparkContext';

interface EditableTextProps {
  contentKey: string;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
  className?: string;
  multiline?: boolean;
}

export function EditableText({
  contentKey,
  as = 'span',
  className = '',
  multiline = false,
}: EditableTextProps) {
  const { getText, setDraftValue, devEditMode, auth, drafts } = useSpark();
  const [editing, setEditing] = useState(false);
  const value = getText(contentKey);
  const isModified = contentKey in drafts;

  const canEdit = auth.isDeveloper && devEditMode;

  if (!canEdit) {
    const Tag = as;
    return <Tag className={className}>{value}</Tag>;
  }

  if (editing) {
    return (
      <span className="relative inline-block w-full max-w-full align-top">
        {multiline ? (
          <textarea
            aria-label={`Edit ${contentKey}`}
            value={value}
            autoFocus
            rows={3}
            onChange={(e) => setDraftValue(contentKey, e.target.value)}
            onBlur={() => setEditing(false)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setEditing(false);
            }}
            className="w-full rounded border-2 border-[#2563eb] bg-white px-2.5 py-1.5 font-sans text-base font-normal text-[#111524] shadow-[4px_4px_0px_#2563eb] focus:outline-none"
          />
        ) : (
          <input
            type="text"
            aria-label={`Edit ${contentKey}`}
            value={value}
            autoFocus
            onChange={(e) => setDraftValue(contentKey, e.target.value)}
            onBlur={() => setEditing(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') setEditing(false);
            }}
            className="w-full rounded border-2 border-[#2563eb] bg-white px-2.5 py-1 font-sans text-base font-semibold text-[#111524] shadow-[4px_4px_0px_#2563eb] focus:outline-none"
          />
        )}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            setEditing(false);
          }}
          className="mt-1 inline-flex items-center gap-1 rounded border-2 border-[#111524] bg-[#169c4b] px-2 py-0.5 text-xs font-bold text-white"
        >
          <Check className="h-3.5 w-3.5" />
          Done
        </button>
      </span>
    );
  }

  const Tag = as;
  return (
    <Tag
      role="button"
      tabIndex={0}
      title="Click to edit text in Developer Mode"
      onClick={() => setEditing(true)}
      onKeyDown={(e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setEditing(true);
        }
      }}
      className={`${className} group relative cursor-pointer rounded-sm outline-2 outline-dashed ${
        isModified ? 'outline-[#169c4b] bg-[#e8fdf5]/30' : 'outline-[#2563eb]/70 hover:bg-[#2563eb]/10'
      } transition-colors`}
    >
      {value}
      <span
        aria-hidden="true"
        className="ml-1.5 inline-flex h-5 w-5 items-center justify-center rounded border border-[#111524] bg-[#2563eb] text-white align-middle opacity-80 group-hover:opacity-100"
      >
        <Pencil className="h-3 w-3" />
      </span>
    </Tag>
  );
}
