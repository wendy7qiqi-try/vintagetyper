import React from 'react';
import { CHAR_WIDTH_PX } from '../constants';

interface PaperProps {
  lines: string[];
  currentLineIndex: number;
  isMoving?: boolean;
  staticPage?: boolean; // For rendering finished pages
  manualOffset?: number; // New prop for manual scrolling
}

export const Paper: React.FC<PaperProps> = ({ lines, currentLineIndex, isMoving, staticPage = false, manualOffset = 0 }) => {
  
  // A4 Specs Configuration
  const PAGE_WIDTH = 630;
  const PAGE_HEIGHT = 891;
  
  // 2cm Left Margin (~75px)
  const LEFT_MARGIN = 75; 
  
  // Vertical Alignment Logic
  // Visual Strike Point in App.tsx changed to 140px (Higher up).
  // Container offset -350px.
  // 350 + 140 = 490px internal Y.
  const MACHINE_STRIKE_Y = 490; 
  
  // Top Margin: 3.5cm (~132px).
  const TOP_MARGIN = 132; 
  
  // 1.75x Line Spacing (28px)
  const LINE_HEIGHT = 28; 

  const INITIAL_TOP = MACHINE_STRIKE_Y - TOP_MARGIN;
  
  const yOffset = staticPage 
     ? 0 
     : (INITIAL_TOP - (currentLineIndex * LINE_HEIGHT)) + manualOffset;

  const transitionDuration = (manualOffset !== 0) 
        ? '0ms' 
        : (isMoving ? '600ms' : '100ms');

  return (
    <div className={`${staticPage ? 'relative' : 'absolute'} inset-0 pointer-events-none flex justify-center overflow-visible perspective-[1200px]`}>
      {/* The Paper Sheet */}
      <div 
        className={`relative shadow-[0_1px_3px_rgba(0,0,0,0.05),0_8px_16px_rgba(0,0,0,0.1)] ${staticPage ? 'shadow-md border border-gray-200' : ''}`}
        style={{
           width: `${PAGE_WIDTH}px`, 
           height: `${PAGE_HEIGHT}px`, 
           // Reduced rotation slightly to make text clearer, but kept enough for the 'leaning back' effect
           transform: staticPage 
                ? 'none' 
                : `translateY(${yOffset}px) rotateX(18deg) translateZ(-10px)`,
           transformOrigin: '50% 550px', // Pivot closer to the typing line
           transitionProperty: 'transform',
           transitionDuration: transitionDuration, 
           transitionTimingFunction: isMoving ? 'cubic-bezier(0.25, 1, 0.5, 1)' : 'ease-out',
           // Pure white background with subtle gradient for depth
           background: 'linear-gradient(to bottom, #ffffff 0%, #fbfbfb 100%)'
        }}
      >
         {/* Paper Texture Overlay (Enhanced Grain) */}
         {/* Using a custom SVG texture with higher opacity to ensure it's visible on white */}
         <div 
            className="absolute inset-0 pointer-events-none z-0 mix-blend-multiply"
            style={{ 
                opacity: 0.6,
                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.15'/%3E%3C/svg%3E")`
            }}
         ></div>
         
         {/* Cylindrical Curve Simulation - The "Rolled" Look */}
         {!staticPage && (
             <>
                {/* Deep shadow at the very bottom edge where it disappears */}
                <div className="absolute bottom-0 left-0 w-full h-[150px] bg-gradient-to-t from-gray-300/80 via-gray-200/30 to-transparent pointer-events-none z-20"></div>
                {/* Highlight just above the shadow to simulate the top of the curve */}
                <div className="absolute bottom-[100px] left-0 w-full h-[80px] bg-gradient-to-t from-white/60 to-transparent pointer-events-none z-20 mix-blend-overlay"></div>
             </>
         )}

         {/* Content Container */}
         <div 
            className="w-full h-full relative z-10"
         >
            {lines.map((line, idx) => (
                <div 
                    key={idx} 
                    className="whitespace-pre absolute left-0 w-full flex items-center"
                    style={{ 
                        paddingLeft: `${LEFT_MARGIN}px`,
                        top: `${TOP_MARGIN + (idx * LINE_HEIGHT)}px`, 
                        height: `${LINE_HEIGHT}px`,
                        fontFamily: '"Courier Prime", "Special Elite", monospace',
                        fontSize: '16px', // 12pt
                        lineHeight: '28px', // 1.75 spacing
                        color: '#1a1a1a', // Slightly darker black for better contrast on white
                    }}
                >
                    {line.split('').map((char, charIdx) => (
                        <span key={charIdx} className="inline-block relative flex-shrink-0 text-center" style={{ width: `${CHAR_WIDTH_PX}px` }}>
                            {/* Ink Bleed / Press effect */}
                            <span className="relative z-10 opacity-[0.85]" style={{ textShadow: '0px 0px 1px rgba(0,0,0,0.5), 0.5px 0.5px 0px rgba(0,0,0,0.1)' }}>{char}</span>
                        </span>
                    ))}
                </div>
            ))}
         </div>
      </div>
    </div>
  );
};