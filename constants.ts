import { KeyConfig, KeyType } from './types';

// Updated sounds to match authentic mechanical typewriter reference from Mixkit
export const SOUND_URLS = {
  // "Mechanical typewriter hit" (Mixkit 1362)
  KEY_PRESS: "https://assets.mixkit.co/active_storage/sfx/1362/1362-preview.mp3",
  // Use same hit sound for space to ensure consistency, avoiding the "ding" sound
  SPACE: "https://assets.mixkit.co/active_storage/sfx/1362/1362-preview.mp3",
  // "Typewriter classic return" (Mixkit 1381)
  ENTER: "https://assets.mixkit.co/active_storage/sfx/1381/1381-preview.mp3", 
  DING: "https://assets.mixkit.co/active_storage/sfx/970/970-preview.mp3",
  // Paper feed sound for scrolling
  PAPER: "https://assets.mixkit.co/active_storage/sfx/1377/1377-preview.mp3",
};

// A4 Paper Ratio Simulation
// A4 is 210mm wide. At our scale (approx 3px/mm), width is ~630px.
// Font Size: 12pt (~16px). 
// Courier Char Width (approx 0.6em): 16px * 0.6 = 9.6px.
// Left Margin: 2cm -> ~75px.
// Right Margin: 2cm -> ~75px.
// Printable width: 630 - 75 - 75 = 480px.
// 480px / 9.6px/char = 50 chars.

export const MAX_CHARS_PER_LINE = 50; 
export const CHAR_WIDTH_PX = 9.6; 

// A4 height is 297mm -> ~891px.
// Top Margin 132px (3.5cm). Bottom Margin 120px (4cm).
// Printable: 891 - 132 - 120 = 639px. 
// Line Height: 1.75x of 16px = 28px.
// 639 / 28px line-height = ~22.8 lines -> 22 lines.
export const MAX_LINES_PER_PAGE = 22;

export const KEYBOARD_LAYOUT: KeyConfig[] = [
  // Row 1 (Numbers & Symbols)
  { id: '`', label: '`', secondaryLabel: '~', type: KeyType.CHAR, row: 1 },
  { id: '1', label: '1', secondaryLabel: '!', type: KeyType.CHAR, row: 1 },
  { id: '2', label: '2', secondaryLabel: '@', type: KeyType.CHAR, row: 1 },
  { id: '3', label: '3', secondaryLabel: '#', type: KeyType.CHAR, row: 1 },
  { id: '4', label: '4', secondaryLabel: '$', type: KeyType.CHAR, row: 1 },
  { id: '5', label: '5', secondaryLabel: '%', type: KeyType.CHAR, row: 1 },
  { id: '6', label: '6', secondaryLabel: '^', type: KeyType.CHAR, row: 1 },
  { id: '7', label: '7', secondaryLabel: '&', type: KeyType.CHAR, row: 1 },
  { id: '8', label: '8', secondaryLabel: '*', type: KeyType.CHAR, row: 1 },
  { id: '9', label: '9', secondaryLabel: '(', type: KeyType.CHAR, row: 1 },
  { id: '0', label: '0', secondaryLabel: ')', type: KeyType.CHAR, row: 1 },
  { id: '-', label: '-', secondaryLabel: '_', type: KeyType.CHAR, row: 1 },
  { id: '=', label: '=', secondaryLabel: '+', type: KeyType.CHAR, row: 1 },
  { id: 'Backspace', label: '←', type: KeyType.BACKSPACE, row: 1, width: 'w-16' },

  // Row 2
  { id: 'Tab', label: 'TAB', type: KeyType.TAB, row: 2, width: 'w-20' },
  { id: 'q', label: 'Q', type: KeyType.CHAR, row: 2 },
  { id: 'w', label: 'W', type: KeyType.CHAR, row: 2 },
  { id: 'e', label: 'E', type: KeyType.CHAR, row: 2 },
  { id: 'r', label: 'R', type: KeyType.CHAR, row: 2 },
  { id: 't', label: 'T', type: KeyType.CHAR, row: 2 },
  { id: 'y', label: 'Y', type: KeyType.CHAR, row: 2 },
  { id: 'u', label: 'U', type: KeyType.CHAR, row: 2 },
  { id: 'i', label: 'I', type: KeyType.CHAR, row: 2 },
  { id: 'o', label: 'O', type: KeyType.CHAR, row: 2 },
  { id: 'p', label: 'P', type: KeyType.CHAR, row: 2 },
  { id: '[', label: '[', secondaryLabel: '{', type: KeyType.CHAR, row: 2 },
  { id: ']', label: ']', secondaryLabel: '}', type: KeyType.CHAR, row: 2 },
  { id: '\\', label: '\\', secondaryLabel: '|', type: KeyType.CHAR, row: 2 },

  // Row 3
  { id: 'CapsLock', label: 'CAPS', type: KeyType.CAPS, row: 3, width: 'w-24' },
  { id: 'a', label: 'A', type: KeyType.CHAR, row: 3 },
  { id: 's', label: 'S', type: KeyType.CHAR, row: 3 },
  { id: 'd', label: 'D', type: KeyType.CHAR, row: 3 },
  { id: 'f', label: 'F', type: KeyType.CHAR, row: 3 },
  { id: 'g', label: 'G', type: KeyType.CHAR, row: 3 },
  { id: 'h', label: 'H', type: KeyType.CHAR, row: 3 },
  { id: 'j', label: 'J', type: KeyType.CHAR, row: 3 },
  { id: 'k', label: 'K', type: KeyType.CHAR, row: 3 },
  { id: 'l', label: 'L', type: KeyType.CHAR, row: 3 },
  { id: ';', label: ';', secondaryLabel: ':', type: KeyType.CHAR, row: 3 },
  { id: '\'', label: "'", secondaryLabel: '"', type: KeyType.CHAR, row: 3 },
  { id: 'Enter', label: 'RETURN', type: KeyType.ENTER, row: 3, width: 'w-24' },

  // Row 4
  { id: 'ShiftLeft', label: 'SHIFT', type: KeyType.SHIFT, row: 4, width: 'w-28' },
  { id: 'z', label: 'Z', type: KeyType.CHAR, row: 4 },
  { id: 'x', label: 'X', type: KeyType.CHAR, row: 4 },
  { id: 'c', label: 'C', type: KeyType.CHAR, row: 4 },
  { id: 'v', label: 'V', type: KeyType.CHAR, row: 4 },
  { id: 'b', label: 'B', type: KeyType.CHAR, row: 4 },
  { id: 'n', label: 'N', type: KeyType.CHAR, row: 4 },
  { id: 'm', label: 'M', type: KeyType.CHAR, row: 4 },
  { id: ',', label: ',', secondaryLabel: '<', type: KeyType.CHAR, row: 4 },
  { id: '.', label: '.', secondaryLabel: '>', type: KeyType.CHAR, row: 4 },
  { id: '/', label: '/', secondaryLabel: '?', type: KeyType.CHAR, row: 4 },
  { id: 'ShiftRight', label: 'SHIFT', type: KeyType.SHIFT, row: 4, width: 'w-28' },

  // Row 5
  { id: 'Space', label: '', type: KeyType.SPACE, row: 5, width: 'w-[440px]' },
];