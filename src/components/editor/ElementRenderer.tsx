'use client';

import type { PageElement } from '@/lib/types';
import TextBlock from './TextBlock';
import ImageBlock from './ImageBlock';
import ChartBlock from './ChartBlock';
import ShapeBlock from './ShapeBlock';

interface Props {
  element: PageElement;
  isSelected: boolean;
  onUpdate?: (id: string, updates: Partial<PageElement>) => void;
}

export default function ElementRenderer({ element, isSelected, onUpdate }: Props) {
  switch (element.type) {
    case 'text':
      return <TextBlock element={element} isSelected={isSelected} onUpdate={onUpdate} />;
    case 'image':
      return <ImageBlock element={element} isSelected={isSelected} onUpdate={onUpdate} />;
    case 'chart':
      return <ChartBlock element={element} />;
    case 'shape':
      return <ShapeBlock element={element} />;
    default:
      return null;
  }
}
