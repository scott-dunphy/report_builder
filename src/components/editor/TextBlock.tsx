'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import TextStyleExt from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import FontFamily from '@tiptap/extension-font-family';
import Underline from '@tiptap/extension-underline';
import type { TextElement } from '@/lib/types';
import { useReportStore } from '@/stores/reportStore';
import { useCallback, useEffect, useState } from 'react';
import TextToolbar from './TextToolbar';

interface Props {
  element: TextElement;
  isSelected: boolean;
  onUpdate?: (id: string, updates: Partial<TextElement>) => void;
}

export default function TextBlock({ element, isSelected, onUpdate }: Props) {
  const storeUpdate = useReportStore(s => s.updateElement);
  const updateElement = onUpdate || storeUpdate;
  const [isEditing, setIsEditing] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyleExt,
      Color,
      FontFamily,
      Underline,
    ],
    content: element.content,
    editable: false,
    onUpdate: ({ editor }) => {
      updateElement(element.id, { content: editor.getHTML() });
    },
  });

  useEffect(() => {
    if (!isSelected) {
      setIsEditing(false);
      if (editor) editor.setEditable(false);
    }
  }, [isSelected, editor]);

  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (editor) {
      setIsEditing(true);
      editor.setEditable(true);
      editor.commands.focus();
    }
  }, [editor]);

  return (
    <div
      onDoubleClick={handleDoubleClick}
      style={{
        width: '100%',
        height: '100%',
        padding: element.padding ?? 8,
        fontSize: element.fontSize ?? 14,
        fontFamily: element.fontFamily,
        color: element.color,
        textAlign: element.textAlign,
        backgroundColor: element.backgroundColor || 'transparent',
        overflow: 'hidden',
        fontWeight: element.fontWeight,
        columnCount: element.columns ?? 1,
        columnGap: element.columnGap ?? 24,
        columnRule: (element.columns ?? 1) > 1 ? '1px solid #e5e7eb' : 'none',
      }}
    >
      {isEditing && editor && (
        <div
          style={{
            position: 'absolute',
            top: -40,
            left: 0,
            zIndex: 1000,
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <TextToolbar editor={editor} />
        </div>
      )}
      <EditorContent editor={editor} style={{ width: '100%', height: '100%' }} />
    </div>
  );
}
