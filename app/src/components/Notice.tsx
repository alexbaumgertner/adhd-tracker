import { useEffect } from 'react';

export const NOTICE_MS = 9000;

/** A status message. It hides itself after 9 seconds. */
export function Notice({ message, onHide }: { message: string | null; onHide: () => void }) {
  useEffect(() => {
    if (message === null) return;
    const id = setTimeout(onHide, NOTICE_MS);
    return () => clearTimeout(id);
  }, [message, onHide]);

  return (
    <div id="notice" role="status" hidden={message === null}>
      {message}
    </div>
  );
}
