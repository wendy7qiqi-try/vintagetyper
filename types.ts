export enum KeyType {
  CHAR = 'CHAR',
  SPACE = 'SPACE',
  ENTER = 'ENTER',
  BACKSPACE = 'BACKSPACE',
  SHIFT = 'SHIFT',
  CAPS = 'CAPS',
  TAB = 'TAB',
  CONTROL = 'CONTROL', // For UI triggers
}

export interface KeyConfig {
  id: string;
  label: string;
  secondaryLabel?: string; // For shift characters like !, @, #
  type: KeyType;
  width?: string; // Tailwind width class
  row: number;
  keyCode?: number; // Optional mapping for physical keyboard
}

export interface TypewriterState {
  lines: string[];
  currentLineIndex: number;
  currentColIndex: number; // Character position in the current line
  isPaperMoving: boolean;
}

export interface SoundEffects {
  playKey: () => void;
  playSpace: () => void;
  playEnter: () => void;
  playDing: () => void;
}