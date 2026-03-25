'use client';

import type { ShapeElement } from '@/lib/types';

interface Props {
  element: ShapeElement;
}

export default function ShapeBlock({ element }: Props) {
  const strokeStyle = element.strokeStyle ?? 'solid';

  if (element.shapeType === 'line' || element.shapeType === 'divider') {
    const color = element.stroke ?? element.fill ?? '#1a365d';
    const thickness = element.strokeWidth ?? 2;

    if (strokeStyle === 'solid') {
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
          <div style={{ width: '100%', height: thickness, backgroundColor: color }} />
        </div>
      );
    }
    return (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
        <div style={{
          width: '100%', height: 0,
          borderTop: `${thickness}px ${strokeStyle} ${color}`,
        }} />
      </div>
    );
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: element.fill ?? 'transparent',
        border: element.stroke ? `${element.strokeWidth ?? 1}px ${strokeStyle} ${element.stroke}` : 'none',
        borderRadius: element.borderRadius ?? 0,
      }}
    />
  );
}
