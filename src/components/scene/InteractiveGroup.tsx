import type { ReactNode } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { useDacStore } from '../../store/useDacStore';
import type { PartId } from '../../types/dac';

interface InteractiveGroupProps {
  partId: PartId;
  position?: [number, number, number];
  children: ReactNode;
}

export function InteractiveGroup({
  partId,
  position,
  children,
}: InteractiveGroupProps) {
  const setHoveredPart = useDacStore((s) => s.setHoveredPart);
  const setSelectedPart = useDacStore((s) => s.setSelectedPart);
  const visible = useDacStore((s) => s.layerVisible[partId]);

  if (!visible) return null;

  const onPointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHoveredPart(partId);
    document.body.style.cursor = 'pointer';
  };

  const onPointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (useDacStore.getState().hoveredPart === partId) {
      setHoveredPart(null);
      document.body.style.cursor = 'auto';
    }
  };

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const current = useDacStore.getState().selectedPart;
    setSelectedPart(current === partId ? null : partId);
  };

  return (
    <group
      name={`part-${partId}`}
      position={position}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
      onClick={onClick}
    >
      {children}
    </group>
  );
}

/** Subtle highlight intensity for hovered or selected components */
export function usePartHighlight(partId: PartId): {
  isHovered: boolean;
  isSelected: boolean;
  emissiveColor: string;
  emissiveIntensity: number;
} {
  const isHovered = useDacStore((s) => s.hoveredPart === partId);
  const isSelected = useDacStore((s) => s.selectedPart === partId);

  if (isSelected) {
    return {
      isHovered,
      isSelected,
      emissiveColor: '#0284c7',
      emissiveIntensity: 0.22,
    };
  }
  if (isHovered) {
    return {
      isHovered,
      isSelected,
      emissiveColor: '#38bdf8',
      emissiveIntensity: 0.14,
    };
  }
  return {
    isHovered: false,
    isSelected: false,
    emissiveColor: '#000000',
    emissiveIntensity: 0,
  };
}
