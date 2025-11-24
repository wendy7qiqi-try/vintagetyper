import React from 'react';
import { KeyConfig, KeyType } from '../types';

interface KeyCapProps {
  config: KeyConfig;
  activeId: string | null;
  onClick: (id: string) => void;
}

export const KeyCap: React.FC<KeyCapProps> = ({ config, activeId, onClick }) => {
  const isPressed = activeId === config.id || activeId === config.label.toLowerCase();
  
  // Shape definition
  // Spacebar gets a pill shape.
  // Standard keys are circles (w-12 h-12 rounded-full).
  // Wide keys (Tab, Shift) are pills (rounded-full on rectangular div).
  const shapeClasses = config.type === KeyType.SPACE ? 'rounded-[9999px] h-12' : 'rounded-full h-12 w-12';

  const baseClasses = `
    relative flex items-center justify-center 
    transition-all duration-75 ease-out
    cursor-pointer select-none
    ${shapeClasses}
    ${config.width ? config.width : 'w-12'}
  `;

  // 3D Shadows
  const unpressedShadow = 'shadow-[0_4px_0_#999,0_6px_6px_rgba(0,0,0,0.4)]';
  const pressedShadow = 'shadow-[0_1px_0_#999,0_2px_2px_rgba(0,0,0,0.4)]';

  const depthClasses = isPressed 
    ? `${pressedShadow} transform translate-y-[4px]` 
    : `${unpressedShadow} transform translate-y-0 hover:translate-y-[1px]`;

  // Chrome Outer Ring
  const surfaceClasses = `
    bg-[#e6e6e6] border-[3px] border-[#cccccc] ring-1 ring-white/60 ring-inset
    ${config.type === KeyType.SPACE ? 'shadow-[inset_0_2px_10px_rgba(255,255,255,0.8)]' : ''}
  `;

  // Key Face (Ivory Insert) styling
  const isChar = config.type === KeyType.CHAR;
  
  // Standard text styling
  const fontClasses = "font-mono font-bold text-[#1a1a1a] z-10 leading-none";

  // The Ivory Insert geometry
  const insertGeometry = isChar 
      ? 'w-9 h-9 rounded-full' // Fixed circle for letters
      : 'w-[calc(100%-6px)] h-[calc(100%-6px)] rounded-[inherit]'; // Fill oval for others

  const insertClasses = `
    bg-[#fdfdfd] 
    flex flex-col items-center justify-center 
    shadow-[inset_0_1px_2px_rgba(0,0,0,0.1)]
    ${insertGeometry}
  `;

  return (
    <div 
      className={`${baseClasses} ${surfaceClasses} ${depthClasses} mx-0.5`}
      onMouseDown={() => onClick(config.id)}
    >
      <span className={`${insertClasses} ${fontClasses}`}>
        {config.secondaryLabel && (
            <span className="text-[9px] opacity-70 mb-0.5">{config.secondaryLabel}</span>
        )}
        <span className={config.secondaryLabel ? "text-sm" : "text-base"}>
            {config.label}
        </span>
      </span>
    </div>
  );
};