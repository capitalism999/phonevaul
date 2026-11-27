import { useCallback, useEffect, useRef, useState } from 'react';
import { copyToClipboard } from './format';

export type CopyState = 'idle' | 'ok' | 'fail';

/** Копирование с обратной связью: состояние сбрасывается через `ms`, повторные клики не мигают */
export function useCopy(ms = 1500): [CopyState, (text: string) => void] {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = useCallback(
    (text: string) => {
      window.clearTimeout(timer.current);
      setState(copyToClipboard(text) ? 'ok' : 'fail');
      timer.current = window.setTimeout(() => setState('idle'), ms);
    },
    [ms],
  );

  return [state, copy];
}
