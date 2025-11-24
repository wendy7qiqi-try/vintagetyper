import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { jsPDF } from 'jspdf';
import { KeyCap } from './components/KeyCap';
import { Paper } from './components/Paper';
import { KEYBOARD_LAYOUT, MAX_CHARS_PER_LINE, CHAR_WIDTH_PX, MAX_LINES_PER_PAGE } from './constants';
import { useAudio } from './hooks/useAudio';
import { KeyConfig, KeyType } from './types';

export default function App() {
  const [activeKeyId, setActiveKeyId] = useState<string | null>(null);
  const [lines, setLines] = useState<string[]>(['']);
  const [finishedPages, setFinishedPages] = useState<string[][]>([]);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [currentColIndex, setCurrentColIndex] = useState(0);
  const [manualOffset, setManualOffset] = useState(0);
  
  const [hasStarted, setHasStarted] = useState(false);
  
  const [isCarriageReturning, setIsCarriageReturning] = useState(false);
  const [isMachineReady, setIsMachineReady] = useState(false);
  
  // Visual state for the type hammer strike
  const [isStriking, setIsStriking] = useState(false);
  
  const currentLineIndexRef = useRef(currentLineIndex);
  const currentColIndexRef = useRef(currentColIndex);
  const linesRef = useRef(lines);
  const isCarriageReturningRef = useRef(isCarriageReturning);
  const hasStartedRef = useRef(hasStarted);
  
  const containerRef = useRef<HTMLDivElement>(null);

  // Keep refs synced
  useEffect(() => {
    currentLineIndexRef.current = currentLineIndex;
    currentColIndexRef.current = currentColIndex;
    linesRef.current = lines;
    isCarriageReturningRef.current = isCarriageReturning;
    hasStartedRef.current = hasStarted;
  }, [currentLineIndex, currentColIndex, lines, isCarriageReturning, hasStarted]);

  useEffect(() => {
      // Focus the container on mount to allow immediate typing
      if (containerRef.current) {
        containerRef.current.focus();
      }

      const timer = setTimeout(() => {
          setIsMachineReady(true);
      }, 800);
      return () => clearTimeout(timer);
  }, []);

  const { playKey, playSpace, playEnter, playPaper } = useAudio(); 

  // Mouse Wheel handler
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
        if (!hasStartedRef.current || !isMachineReady) return;
        e.preventDefault(); 
        
        if (Math.abs(e.deltaY) < 10) return;

        const direction = e.deltaY > 0 ? 1 : -1;
        
        setLines(prevLines => {
            const currentIdx = currentLineIndexRef.current;
            let newIdx = currentIdx + direction;
            if (newIdx < 0) newIdx = 0;
            if (newIdx >= MAX_LINES_PER_PAGE) newIdx = MAX_LINES_PER_PAGE - 1;

            if (newIdx > prevLines.length - 1) {
                 return [...prevLines, ""];
            }
            
            if (newIdx !== currentIdx) {
                setCurrentLineIndex(newIdx);
                const targetLineLength = (newIdx < prevLines.length) ? prevLines[newIdx].length : 0;
                setCurrentColIndex(targetLineLength); 
                playPaper(); 
            }
            return prevLines;
        });
    };
    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => window.removeEventListener('wheel', handleWheel);
  }, [isMachineReady]);
  
  const processInput = (keyId: string | null, type: KeyType, charVal?: string) => {
    if (!hasStartedRef.current) {
        if (type === KeyType.ENTER) {
            setHasStarted(true);
            playEnter();
            setIsCarriageReturning(true);
            setTimeout(() => setIsCarriageReturning(false), 1000);
        }
        return;
    }

    if (isCarriageReturningRef.current || !isMachineReady) return;

    const currentLineIdx = currentLineIndexRef.current;
    const currentLines = linesRef.current;
    const currentLine = currentLines[currentLineIdx] || "";
    // Strict check for line limit
    const isFull = currentLine.length >= MAX_CHARS_PER_LINE;

    if (keyId) {
        setActiveKeyId(keyId);
        setTimeout(() => setActiveKeyId(null), 100);
    }

    if (type === KeyType.CHAR) {
        if (isFull) return;
        
        playKey();
        setIsStriking(true);
        // Snappier animation: 60ms
        setTimeout(() => setIsStriking(false), 60);

        setLines(prev => {
            const newLines = [...prev];
            let charToPrint = charVal;
            if (!charToPrint && keyId) {
                charToPrint = KEYBOARD_LAYOUT.find(k => k.id === keyId)?.label || keyId;
            }
            if (!charToPrint) return prev;
            
            // Auto-Capitalization Logic
            if (charToPrint.length === 1 && /[a-z]/.test(charToPrint)) {
                let textBefore = "";
                if (newLines[currentLineIdx].length > 0) {
                     textBefore = newLines[currentLineIdx];
                } else if (currentLineIdx > 0) {
                     textBefore = newLines[currentLineIdx - 1];
                }

                const isStartOfDoc = currentLineIdx === 0 && newLines[currentLineIdx].length === 0;
                
                const trimmedBefore = textBefore.trimEnd();
                const lastChar = trimmedBefore.length > 0 ? trimmedBefore[trimmedBefore.length - 1] : '';
                const isAfterPunctuation = ['.', '!', '?'].includes(lastChar);
                
                if (isStartOfDoc || (isAfterPunctuation && (textBefore.length === 0 || textBefore.endsWith(' ')))) {
                     charToPrint = charToPrint.toUpperCase();
                }
            }

            newLines[currentLineIdx] = (newLines[currentLineIdx] || "") + charToPrint;
            return newLines;
        });
        setCurrentColIndex(prev => prev + 1);
    } else if (type === KeyType.SPACE) {
        // Strictly prevent space from doing anything if line is full
        if (isFull || currentColIndexRef.current >= MAX_CHARS_PER_LINE) return;
        
        playSpace();
        setLines(prev => {
            const newLines = [...prev];
            newLines[currentLineIdx] = (newLines[currentLineIdx] || "") + " ";
            return newLines;
        });
        setCurrentColIndex(prev => prev + 1);
    } else if (type === KeyType.BACKSPACE) {
        playKey();
        
        if (currentLine.length > 0) {
             setLines(prev => {
                 const newLines = [...prev];
                 newLines[currentLineIdx] = newLines[currentLineIdx].slice(0, -1);
                 return newLines;
             });
             setCurrentColIndex(prev => Math.max(0, prev - 1));
        } else {
            if (currentLineIdx > 0) {
                 const prevLineLength = currentLines[currentLineIdx - 1].length;
                 setLines(prev => {
                     const newLines = [...prev];
                     newLines.splice(currentLineIdx, 1);
                     return newLines;
                 });
                 setCurrentLineIndex(prev => prev - 1);
                 setCurrentColIndex(prevLineLength);
            }
        }
    } else if (type === KeyType.ENTER) {
        playEnter();
        setIsCarriageReturning(true);
        
        const isPageFinished = currentLineIdx + 1 >= MAX_LINES_PER_PAGE;
        
        if (isPageFinished) {
             setTimeout(() => {
                setIsCarriageReturning(false);
                setFinishedPages(prev => [...prev, linesRef.current]);
                setLines(['']);
                setCurrentLineIndex(0);
                setCurrentColIndex(0);
              }, 800);
        } else {
             setLines(prev => {
                 const newLines = [...prev];
                 if (currentLineIdx === newLines.length - 1) {
                     newLines.push("");
                 } 
                 return newLines;
             });
             setCurrentLineIndex(prev => prev + 1);
             setTimeout(() => {
                  setIsCarriageReturning(false);
                  setCurrentColIndex(0);
              }, 800); 
        }
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isMachineReady) return;
      if (e.repeat) return;

      let keyChar = e.key;
      
      let mappedKey = KEYBOARD_LAYOUT.find(k => {
          if (k.id.toLowerCase() === keyChar.toLowerCase()) return true;
          if (k.label.toLowerCase() === keyChar.toLowerCase()) return true;
          if (k.secondaryLabel === keyChar) return true;
          return false;
      });

      if (e.code === 'Space') mappedKey = KEYBOARD_LAYOUT.find(k => k.type === KeyType.SPACE);
      if (e.key === 'Enter') mappedKey = KEYBOARD_LAYOUT.find(k => k.type === KeyType.ENTER);
      if (e.key === 'Backspace') mappedKey = KEYBOARD_LAYOUT.find(k => k.type === KeyType.BACKSPACE);
      if (e.key === 'Tab') mappedKey = KEYBOARD_LAYOUT.find(k => k.type === KeyType.TAB);
      
      if (e.key === 'Shift') {
          if (e.location === KeyboardEvent.DOM_KEY_LOCATION_RIGHT) {
              mappedKey = KEYBOARD_LAYOUT.find(k => k.id === 'ShiftRight');
          } else {
              mappedKey = KEYBOARD_LAYOUT.find(k => k.id === 'ShiftLeft');
          }
      }

      if (mappedKey) {
        e.preventDefault();
        processInput(mappedKey.id, mappedKey.type, (mappedKey.type === KeyType.CHAR) ? e.key : undefined);
      } 
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          processInput(null, KeyType.CHAR, e.key);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMachineReady]);

  const handleNewPage = () => {
    if (!isMachineReady) return;
    playEnter(); 
    setIsCarriageReturning(true);
    
    setTimeout(() => {
        setIsCarriageReturning(false);
        if (linesRef.current.length > 0 && linesRef.current[0] !== '') {
            setFinishedPages(prev => [...prev, linesRef.current]);
        }
        setLines(['']);
        setCurrentLineIndex(0);
        setCurrentColIndex(0);
    }, 800);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    doc.setFont("Courier");
    
    // Screen pixel ratio to mm is 3px = 1mm.
    // Font size 16px -> 5.33mm cap height.
    // In points: 5.33 / 0.3527 ~ 15pt.
    // This ensures the text width and height match the screen layout.
    doc.setFontSize(15); 

    // Derived from screen constants:
    // TOP_MARGIN (px) = 132. 132 / 3 = 44mm.
    // LEFT_MARGIN (px) = 75. 75 / 3 = 25mm.
    // LINE_HEIGHT (px) = 28. 28 / 3 = 9.33mm.

    const TOP_MARGIN = 44;
    const LEFT_MARGIN = 25;
    const LINE_HEIGHT_MM = 9.33; 

    const allPages = [...finishedPages, linesRef.current];

    allPages.forEach((pageLines, pageIndex) => {
       if (pageIndex > 0) {
           doc.addPage();
       }
       pageLines.forEach((line, lineIndex) => {
           const yPos = TOP_MARGIN + (lineIndex * LINE_HEIGHT_MM);
           // jsPDF text baseline is bottom-left usually, but standard text() uses y as baseline.
           // We might need small adjustment if baseline differs, but standard is acceptable.
           doc.text(line, LEFT_MARGIN, yPos);
       });
    });

    doc.save('vintage_typewriter_doc.pdf');
  };

  const rows = [1, 2, 3, 4, 5];
  const CARRIAGE_START_OFFSET = 250; 
  
  const targetX = isMachineReady && hasStarted
      ? CARRIAGE_START_OFFSET - (currentColIndex * CHAR_WIDTH_PX)
      : 0;

  return (
    <div 
        ref={containerRef}
        tabIndex={0}
        className="flex flex-col items-center justify-end min-h-screen bg-[#f5f5f0] relative selection:bg-transparent font-sans overflow-hidden pb-10 outline-none"
    >
      
      <div className="fixed top-8 left-8 z-50 select-none pointer-events-none mix-blend-multiply">
          <h1 className="font-typewriter text-4xl font-bold text-gray-800 opacity-90 tracking-tighter">VintageType<span className="text-black">.</span></h1>
          <p className="text-xs font-mono text-gray-600 mt-1 tracking-widest uppercase">Type in an old way.</p>
      </div>

      <div className="fixed top-8 right-8 z-50 flex gap-4">
          <button 
             onClick={handleNewPage}
             className="px-6 py-2 bg-[#ffffff] text-[#1a1a1a] font-mono text-xs tracking-widest rounded-sm shadow-lg hover:bg-[#e0e0e0] transition-all border border-gray-400 flex items-center gap-2"
          >
             <span>NEW PAGE</span>
          </button>
          <button 
             onClick={handleExportPDF}
             className="px-6 py-2 bg-[#1a1a1a] text-[#f0f0f0] font-mono text-xs tracking-widest rounded-sm shadow-lg hover:bg-[#000000] transition-all border border-gray-700 flex items-center gap-2"
          >
             <span>EXPORT PDF</span>
          </button>
      </div>

      {!hasStarted && isMachineReady && (
          <div className="fixed top-[40%] left-1/2 transform -translate-x-1/2 z-[60] pointer-events-none">
             <div className="animate-pulse bg-black text-white px-6 py-3 rounded font-mono text-sm tracking-widest shadow-2xl border border-gray-700">
                 PRESS [RETURN] TO START
             </div>
          </div>
      )}

      {finishedPages.length > 0 && (
        <div className="absolute top-[120px] left-8 lg:left-16 z-0 pointer-events-auto">
           {finishedPages.map((pLines, idx) => {
             // Pseudo-random randomness for natural stacking look
             // Use prime numbers to avoid repeating patterns based purely on index
             const rotation = -4 + ((idx * 13) % 9); // Range approx -4 to +4 deg
             const offsetX = ((idx * 7) % 15); // 0 to 14px shift
             const offsetY = idx * 3; 
             
             return (
             <div 
                key={idx} 
                className="absolute top-0 left-0 transition-all duration-500 ease-out origin-top-left hover:z-50 group cursor-pointer" 
                style={{ 
                    transform: `translate(${offsetX}px, ${offsetY}px) rotate(${rotation}deg)`,
                    zIndex: idx 
                }}
             >
                {/* Wrapper for scale and shadow */}
               <div className="transform scale-[0.5] origin-top-left bg-white p-0 shadow-[2px_4px_12px_rgba(0,0,0,0.15)] border border-gray-200 transition-transform duration-300 group-hover:-translate-y-4 group-hover:shadow-2xl group-hover:rotate-0">
                 {/* Overlay to darken lower pages slightly for depth, fading out on hover */}
                 <div className="absolute inset-0 bg-black/5 z-10 pointer-events-none group-hover:bg-transparent transition-colors"></div>
                 <Paper lines={pLines} currentLineIndex={0} staticPage={true} />
               </div>
             </div>
           )})}
        </div>
      )}

      <div className="relative w-[900px] h-[850px] flex flex-col items-center transform scale-[0.45] sm:scale-[0.6] md:scale-[0.7] lg:scale-[0.8] transition-transform origin-bottom">
        
        {/* UPPER BODY / SPOOL COVER (Grounds the spools) */}
        <div className="absolute top-[140px] w-[900px] h-[200px] z-20 pointer-events-none flex justify-between px-8 items-start">
             {/* This solid shape bridges the gap between the carriage and the keyboard housing */}
             <div className="absolute inset-0 bg-[#080808] rounded-t-[3rem] shadow-2xl transform translate-y-[20px]"></div>
             
             {/* Left Spool Well */}
             <div className="relative z-10 w-28 h-28 bg-[#030303] rounded-full shadow-[inset_0_5px_15px_rgba(0,0,0,0.8)] border-b border-gray-800 flex items-center justify-center">
                 {/* Spool Mechanism */}
                <div className="w-24 h-24 rounded-full bg-[#050505] shadow-lg flex items-center justify-center border border-[#1a1a1a]">
                    <div className="w-[85%] h-[85%] rounded-full bg-[#0f0f0f] border-[4px] border-[#1a1a1a] relative">
                    <div className="absolute inset-0 opacity-20 bg-[repeating-radial-gradient(black_0px,black_2px,transparent_3px,transparent_4px)]"></div>
                    </div>
                    <div className="absolute w-6 h-6 rounded-full bg-gradient-to-br from-gray-400 to-gray-600 shadow-md border border-gray-700 z-20 flex items-center justify-center">
                        <div className="w-2 h-2 bg-black rounded-full opacity-50"></div>
                    </div>
                </div>
             </div>

             {/* Right Spool Well */}
             <div className="relative z-10 w-28 h-28 bg-[#030303] rounded-full shadow-[inset_0_5px_15px_rgba(0,0,0,0.8)] border-b border-gray-800 flex items-center justify-center">
                 {/* Spool Mechanism */}
                <div className="w-24 h-24 rounded-full bg-[#050505] shadow-lg flex items-center justify-center border border-[#1a1a1a]">
                    <div className="w-[85%] h-[85%] rounded-full bg-[#0f0f0f] border-[4px] border-[#1a1a1a] relative">
                        <div className="absolute inset-0 opacity-20 bg-[repeating-radial-gradient(black_0px,black_2px,transparent_3px,transparent_4px)]"></div>
                    </div>
                    <div className="absolute w-6 h-6 rounded-full bg-gradient-to-br from-gray-400 to-gray-600 shadow-md border border-gray-700 z-20 flex items-center justify-center">
                        <div className="w-2 h-2 bg-black rounded-full opacity-50"></div>
                    </div>
                </div>
             </div>
        </div>

        {/* CARRIAGE ASSEMBLY */}
        <div 
            className="absolute top-0 w-full h-full z-20 pointer-events-none flex justify-center"
            style={{ 
                transform: `translateX(${targetX}px)`,
                transition: isCarriageReturning 
                        ? 'transform 1000ms cubic-bezier(0.25, 1, 0.5, 1)' 
                        : 'transform 80ms linear'
            }}
        >
            {/* Paper Table */}
            <div className="absolute top-[-120px] w-[680px] h-80 bg-[#080808] rounded-t-lg border-x-[12px] border-t-[8px] border-[#000] shadow-2xl overflow-hidden">
                <div className="absolute top-2 left-4 right-4 h-[1px] bg-[#c5a028] opacity-40"></div>
                <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-white/10 to-transparent pointer-events-none"></div>
            </div>

            {/* Platen Assembly (Roller) & Frame */}
            <div className="absolute top-[110px] w-[920px] h-[120px] flex items-center justify-center z-10">
                
                {/* Left Carriage End Plate */}
                <div className="absolute left-[20px] w-8 h-24 bg-[#111] border-l border-gray-700 shadow-xl z-20 rounded-l-md">
                     {/* Line Space Lever */}
                     <div className="absolute top-2 -left-4 w-4 h-12 bg-gray-400 rounded-sm origin-bottom rotate-[-10deg] border border-gray-600"></div>
                </div>
                
                {/* Left Knob Assembly */}
                <div className="absolute -left-[55px] flex items-center z-0">
                    {/* Axle */}
                    <div className="w-16 h-4 bg-gradient-to-b from-gray-400 to-gray-600 mr-[-5px] shadow-md"></div>
                    {/* Bushing (Collar) */}
                    <div className="absolute right-[50px] w-3 h-6 bg-[#222] border-r border-gray-600"></div>
                    {/* Knob with Knurling Texture */}
                    <div 
                        className="w-16 h-16 rounded-full shadow-[5px_5px_15px_rgba(0,0,0,0.5)] border-l border-gray-600 flex items-center justify-center relative bg-[#111]"
                        style={{
                            backgroundImage: 'repeating-conic-gradient(#151515 0% 2%, #222 2% 4%)'
                        }}
                    >
                        <div className="w-12 h-12 border-4 border-dashed border-gray-700 rounded-full opacity-50 animate-[spin_5s_linear_infinite]"></div>
                    </div>
                </div>

                {/* Roller Main */}
                <div className="w-[780px] h-full bg-gradient-to-b from-[#252525] via-[#0a0a0a] to-[#1a1a1a] shadow-2xl relative border-x-[4px] border-[#111] z-10">
                   <div className="absolute inset-0 opacity-30 bg-black mix-blend-overlay"></div>
                   {/* Return Lever */}
                   <div className={`absolute -left-[55px] top-[-50px] w-[80px] h-[180px] origin-bottom transition-transform duration-300 z-50 flex flex-col items-end ${isCarriageReturning ? 'rotate-[-20deg]' : 'rotate-0'}`}>
                        <div className="w-5 h-36 bg-gradient-to-r from-gray-300 via-white to-gray-400 rounded-full border border-gray-400 shadow-xl relative">
                             <div className="absolute -top-3 -left-16 w-24 h-8 bg-gradient-to-b from-gray-100 via-white to-gray-300 rounded-l-full rounded-r-sm shadow-md border border-gray-400"></div>
                        </div>
                        <div className="absolute bottom-8 right-0 w-8 h-6 bg-gray-600 rounded-sm transform -skew-x-12"></div>
                   </div>
                </div>

                {/* Right Carriage End Plate */}
                <div className="absolute right-[20px] w-8 h-24 bg-[#111] border-r border-gray-700 shadow-xl z-20 rounded-r-md">
                     {/* Paper Release Lever */}
                     <div className="absolute top-2 -right-2 w-2 h-8 bg-gray-300 rounded-full border border-gray-500 shadow-sm"></div>
                </div>

                {/* Right Knob Assembly */}
                 <div className="absolute -right-[55px] flex items-center z-0">
                     {/* Axle */}
                     <div className="w-16 h-4 bg-gradient-to-b from-gray-400 to-gray-600 ml-[-5px] shadow-md"></div>
                     {/* Bushing (Collar) */}
                     <div className="absolute left-[50px] w-3 h-6 bg-[#222] border-l border-gray-600"></div>
                     {/* Knob with Knurling Texture */}
                    <div 
                        className="w-16 h-16 rounded-full shadow-[-5px_5px_15px_rgba(0,0,0,0.5)] border-r border-gray-600 flex items-center justify-center bg-[#111]"
                        style={{
                            backgroundImage: 'repeating-conic-gradient(#151515 0% 2%, #222 2% 4%)'
                        }}
                    >
                        <div className="w-12 h-12 border-4 border-dashed border-gray-700 rounded-full opacity-50"></div>
                    </div>
                </div>
            </div>

            {/* THE PAPER (Active) */}
            {/* Visual Strike Point: 140px. 
                Container top: -350px.
                Internal Strike Y: 490px.
                Mask set to fade at 600px to avoid 'cutoff' look.
            */}
            <div className="absolute -top-[350px] w-full h-[1200px] z-20 flex justify-center pointer-events-none" style={{
                maskImage: 'linear-gradient(to bottom, black 600px, transparent 650px)', 
                WebkitMaskImage: 'linear-gradient(to bottom, black 600px, transparent 650px)'
            }}>
                <Paper 
                    lines={lines} 
                    currentLineIndex={currentLineIndex} 
                    isMoving={isCarriageReturning}
                    manualOffset={manualOffset}
                />
            </div>
            
            {/* Paper Bail & Scale */}
            <div className="absolute top-[90px] w-[760px] h-4 z-30 flex items-center justify-between pointer-events-none">
                <div className="absolute w-full h-[6px] bg-gradient-to-b from-gray-300 via-white to-gray-400 rounded-full shadow-md opacity-90"></div>
                <div className="absolute w-full h-6 top-[-20px] flex justify-between px-2 opacity-60">
                   {[...Array(30)].map((_, i) => (
                       <div key={i} className={`w-[1px] bg-white shadow-sm ${i % 5 === 0 ? 'h-3' : 'h-1 mt-2'}`}></div>
                   ))}
                </div>
                {/* Bail Rollers */}
                <div className="w-8 h-5 bg-gray-800 rounded-sm shadow-lg border border-black z-10 ml-10 relative">
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-gray-700 to-transparent opacity-50"></div>
                </div>
                <div className="w-8 h-5 bg-gray-800 rounded-sm shadow-lg border border-black z-10 mr-10 relative">
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-gray-700 to-transparent opacity-50"></div>
                </div>
            </div>
        </div>

        {/* CENTER MECHANISM & GUIDES */}
        <div className="absolute top-[260px] w-[800px] h-20 z-40 flex flex-col items-center pointer-events-none">
            
            {/* THE TYPE HAMMER (Striker) */}
            <div className={`absolute -top-[120px] z-[60] w-[2px] h-8 bg-gradient-to-b from-gray-400 via-gray-300 to-gray-600 rounded-sm origin-bottom transition-all duration-[50ms] ${isStriking ? 'opacity-90 translate-y-0' : 'opacity-0 translate-y-8'}`}>
                 <div className="absolute top-0 -left-[2px] w-[6px] h-[5px] bg-[#888] rounded-[1px] shadow-sm border-b border-black/50"></div>
            </div>

            {/* Ribbon Guide (U-Bracket) */}
            <div className="absolute -top-[95px] flex flex-col items-center z-50 pointer-events-none">
                 <div className="w-24 h-10 border-x-[2px] border-b-[2px] border-gray-400/50 flex justify-between items-start rounded-b-xl opacity-80 relative px-1 pt-0.5">
                    <div className="w-2 h-[2px] bg-red-600 shadow-[0_0_2px_red]"></div>
                    <div className="w-2 h-[2px] bg-red-600 shadow-[0_0_2px_red]"></div>
                 </div>
            </div>

            {/* Lower Ribbon Guard Bar */}
            <div className="w-full h-10 bg-gradient-to-b from-[#f3f4f6] to-[#d1d5db] rounded-sm shadow-md flex items-end px-6 border-b border-gray-500 relative overflow-hidden">
                 <div className="absolute top-0 left-0 w-full h-1/2 bg-white opacity-40"></div>
                 <div className="w-full h-3 border-t border-gray-600 flex justify-between opacity-70">
                    {[...Array(40)].map((_,i) => <div key={i} className={`w-[1px] bg-black ${i%5===0 ? 'h-2' : 'h-1'}`}></div>)}
                </div>
            </div>
        </div>

        {/* KEYBOARD HOUSING */}
        <div className="absolute top-[260px] w-[960px] h-[480px] bg-[radial-gradient(circle_at_center_top,_#252525,_#050505_70%)] rounded-[3rem] shadow-[0_40px_80px_rgba(0,0,0,0.9),inset_0_1px_2px_rgba(255,255,255,0.2)] z-50 flex flex-col items-center ring-1 ring-black">
            <div className="absolute inset-0 opacity-[0.04] bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] rounded-[3rem] pointer-events-none"></div>
            <div className="absolute top-3 left-[15%] w-[70%] h-16 bg-gradient-to-b from-white/20 to-transparent rounded-full filter blur-xl pointer-events-none"></div>
            
            {/* Front Body Screws */}
            <div className="absolute top-20 left-12 w-3 h-3 rounded-full bg-gradient-to-br from-gray-400 to-gray-700 shadow-sm border border-black"></div>
            <div className="absolute top-20 right-12 w-3 h-3 rounded-full bg-gradient-to-br from-gray-400 to-gray-700 shadow-sm border border-black"></div>

            <div className="mt-10 border-[1px] border-[#c5a028]/40 px-10 py-2 rounded bg-black shadow-lg relative z-50">
                <span className="text-[#dfbc44] font-serif tracking-[0.25em] text-lg font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] bg-clip-text text-transparent bg-gradient-to-b from-[#ffd700] to-[#b8860b] uppercase">Richer</span>
                <div className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-gradient-to-br from-gray-500 to-black"></div>
                <div className="absolute right-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-gradient-to-br from-gray-500 to-black"></div>
            </div>

            <div className="mt-8 w-[860px] h-[380px] bg-[#121212] rounded-[2rem] shadow-[inset_0_15px_40px_rgba(0,0,0,1)] p-8 pt-12 relative border-t border-[#1a1a1a] overflow-hidden group">
                <div className="absolute top-4 left-1/2 -translate-x-1/2 w-[80%] h-[1px] bg-gradient-to-r from-transparent via-gray-700 to-transparent opacity-50"></div>
                <div className="relative z-50 flex flex-col gap-4 transform scale-[1.0]">
                  {rows.map(rowNum => (
                     <div key={rowNum} className="flex justify-center gap-3">
                        {KEYBOARD_LAYOUT.filter(k => k.row === rowNum).map(key => (
                            <KeyCap 
                                key={key.id} 
                                config={key} 
                                activeId={activeKeyId} 
                                onClick={(id) => processInput(id, key.type)}
                            />
                        ))}
                     </div>
                  ))}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
}