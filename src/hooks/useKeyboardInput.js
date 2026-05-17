import { useEffect } from 'react';
import { KEY_BY_LETTER } from '../utils/keyMap.js';

export function useKeyboardInput({ disabled, onPress, onRelease }) {
  useEffect(() => {
    const held = new Set();

    const handleDown = (event) => {
      if (disabled) return;
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return;

      const key = KEY_BY_LETTER.get(event.key.toUpperCase());
      if (!key || held.has(key.keyboardKey)) return;
      held.add(key.keyboardKey);
      event.preventDefault();
      onPress(key, 'keyboard');
    };

    const handleUp = (event) => {
      const letter = event.key.toUpperCase();
      if (!KEY_BY_LETTER.has(letter)) return;
      held.delete(letter);
      onRelease?.(letter);
    };

    window.addEventListener('keydown', handleDown);
    window.addEventListener('keyup', handleUp);
    return () => {
      window.removeEventListener('keydown', handleDown);
      window.removeEventListener('keyup', handleUp);
    };
  }, [disabled, onPress, onRelease]);
}
