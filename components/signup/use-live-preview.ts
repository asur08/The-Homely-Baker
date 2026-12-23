'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { previewChange, previewFromWizard, type PreviewShop } from '@/components/signup/preview-draft';
import type { WizardState } from '@/components/signup/wizard-state';

/** The live preview for the answers so far, plus the newest "what just changed" line and its count. */
export function useLivePreview(state: WizardState, reached: number) {
  const preview = useMemo(() => previewFromWizard(state, reached), [state, reached]);
  const [change, setChange] = useState<{ text: string | null; id: number }>({ text: null, id: 0 });
  const last = useRef<PreviewShop | null>(null);
  useEffect(() => {
    const text = previewChange(last.current, preview);
    last.current = preview;
    if (text) setChange((c) => ({ text, id: c.id + 1 }));
  }, [preview]);
  return { preview, change };
}
