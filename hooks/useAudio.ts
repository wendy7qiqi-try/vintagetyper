import { useCallback, useEffect, useRef } from 'react';
import { SOUND_URLS } from '../constants';

export const useAudio = () => {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const buffersRef = useRef<Record<string, AudioBuffer>>({});
  const isLoadedRef = useRef(false);

  useEffect(() => {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    audioCtxRef.current = new Ctx();

    const loadSound = async (url: string) => {
      try {
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        if (audioCtxRef.current) {
             return await audioCtxRef.current.decodeAudioData(arrayBuffer);
        }
      } catch (e) {
        console.error("Error loading sound", url, e);
      }
      return null;
    };

    const loadAll = async () => {
      const urls = {
        key: SOUND_URLS.KEY_PRESS,
        space: SOUND_URLS.SPACE,
        enter: SOUND_URLS.ENTER,
        ding: SOUND_URLS.DING,
        paper: SOUND_URLS.PAPER
      };

      const promises = Object.entries(urls).map(async ([key, url]) => {
         const buffer = await loadSound(url);
         if (buffer) buffersRef.current[key] = buffer;
      });

      await Promise.all(promises);
      isLoadedRef.current = true;
    };

    loadAll();

    return () => {
        audioCtxRef.current?.close();
    };
  }, []);

  const playBuffer = useCallback((name: string, options?: { 
    volume?: number, 
    durationCap?: number, 
    playbackRate?: number,
    lowPassFreq?: number,
    randomizePitch?: boolean
  }) => {
      if (!audioCtxRef.current || !buffersRef.current[name]) return;
      
      if (audioCtxRef.current.state === 'suspended') {
          audioCtxRef.current.resume();
      }

      const source = audioCtxRef.current.createBufferSource();
      source.buffer = buffersRef.current[name];
      
      // Subtle pitch randomization to prevent phasing artifacts ("robot/chirp sound")
      // when typing fast with the same sample.
      let rate = options?.playbackRate ?? 1.0;
      if (options?.randomizePitch) {
          // Vary pitch by +/- 3%
          rate = rate + (Math.random() * 0.06 - 0.03);
      }
      source.playbackRate.value = rate;

      const gainNode = audioCtxRef.current.createGain();
      const volume = options?.volume ?? 1.0;
      
      // Initialize volume
      gainNode.gain.setValueAtTime(volume, audioCtxRef.current.currentTime);

      // Filter Chain: Source -> Filter? -> Gain -> Destination
      let lastNode: AudioNode = source;

      if (options?.lowPassFreq) {
          const filter = audioCtxRef.current.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(options.lowPassFreq, audioCtxRef.current.currentTime);
          lastNode.connect(filter);
          lastNode = filter;
      }

      lastNode.connect(gainNode);
      gainNode.connect(audioCtxRef.current.destination);
      
      const startTime = audioCtxRef.current.currentTime;
      source.start(startTime);

      // Envelope & Cutoff Logic
      if (options?.durationCap) {
          // Use exponential ramp for percussion-like decay.
          // This effectively removes the "tail" (the squeak) naturally.
          // We ramp to a very small number (0.001) because exponential ramp cannot hit 0.
          
          // 1. Hold volume for a tiny fraction (attack)
          const attackTime = 0.02; 
          gainNode.gain.setValueAtTime(volume, startTime + attackTime);
          
          // 2. Exponential decay to silence
          // We end the volume ramp BEFORE we stop the source to avoid "clicks"
          const fadeOutEnd = startTime + options.durationCap;
          
          gainNode.gain.exponentialRampToValueAtTime(0.001, fadeOutEnd);
          
          // 3. Stop the source slightly after volume hits near-zero
          source.stop(fadeOutEnd + 0.05);
      }
  }, []);

  // Tuning for "Mechanical typewriter hit" (Mixkit 1362)
  // This sound has a strong initial transient and a metallic squeak tail.
  // We use a 2000Hz filter to cut the highest hiss.
  // We use a 0.09s duration with exponential decay to catch the "Thud" but hide the "Squeak".
  const playKey = useCallback(() => playBuffer('key', { 
    volume: 0.6, 
    durationCap: 0.09, 
    lowPassFreq: 2000, 
    playbackRate: 1.0,
    randomizePitch: true // Critical for removing repetitive "chirping" artifacts
  }), [playBuffer]);

  // Tuning for Spacebar (using same sample as key, but slightly modified)
  const playSpace = useCallback(() => playBuffer('space', { 
    volume: 0.6, 
    durationCap: 0.1,
    lowPassFreq: 1800, // Slightly muffled compared to standard keys
    playbackRate: 0.95, // Slightly lower pitch to simulate bigger key mass
    randomizePitch: true
  }), [playBuffer]);
  
  const playEnter = useCallback(() => playBuffer('enter', { volume: 0.8 }), [playBuffer]);
  
  const playPaper = useCallback(() => playBuffer('paper', { 
    volume: 0.3, 
    durationCap: 0.12,
    playbackRate: 1.2,
    lowPassFreq: 3000 // Soften the paper sound
  }), [playBuffer]);
  
  const playDing = useCallback(() => playBuffer('ding', { volume: 0.3 }), [playBuffer]);

  return { playKey, playSpace, playEnter, playPaper, playDing };
};