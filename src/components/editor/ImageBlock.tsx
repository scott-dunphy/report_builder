'use client';

import type { ImageElement } from '@/lib/types';
import { useReportStore } from '@/stores/reportStore';
import { useCallback } from 'react';

interface Props {
  element: ImageElement;
  isSelected: boolean;
  onUpdate?: (id: string, updates: Partial<ImageElement>) => void;
}

export default function ImageBlock({ element, isSelected, onUpdate }: Props) {
  const storeUpdate = useReportStore(s => s.updateElement);
  const updateElement = onUpdate || storeUpdate;

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        updateElement(element.id, { src: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  }, [element.id, updateElement]);

  const handleClick = useCallback(() => {
    if (!element.src && isSelected) {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = () => {
            updateElement(element.id, { src: reader.result as string });
          };
          reader.readAsDataURL(file);
        }
      };
      input.click();
    }
  }, [element.id, element.src, isSelected, updateElement]);

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      onClick={handleClick}
      style={{
        width: '100%',
        height: '100%',
        borderRadius: element.borderRadius ?? 0,
        opacity: element.opacity ?? 1,
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: element.src ? 'transparent' : '#f1f5f9',
        border: element.src ? 'none' : '2px dashed #94a3b8',
        cursor: !element.src && isSelected ? 'pointer' : 'default',
      }}
    >
      {element.src ? (
        <img
          src={element.src}
          alt=""
          style={{
            width: '100%',
            height: '100%',
            objectFit: element.objectFit,
          }}
          draggable={false}
        />
      ) : (
        <span style={{ color: '#94a3b8', fontSize: 13 }}>
          {isSelected ? 'Click to add image' : 'Image placeholder'}
        </span>
      )}
    </div>
  );
}
