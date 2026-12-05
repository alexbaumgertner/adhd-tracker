import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n';

export const SECTIONS = ['howto', 'today', 'techniques', 'tools', 'review', 'past', 'sources'] as const;

/** The top navigation. The section in view has `aria-current`. */
export function Nav() {
  const [current, setCurrent] = useState<string | null>(null);
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(entry.target.id);
        }
      },
      { rootMargin: '-20% 0px -70% 0px' },
    );
    for (const id of SECTIONS) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const row = rowRef.current;
    const link = current ? row?.querySelector<HTMLElement>(`a[href="#${current}"]`) : null;
    if (!row || !link) return;
    const a = link.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    if (a.left < r.left || a.right > r.right) row.scrollLeft += a.left - r.left - 12;
  }, [current]);

  return (
    <nav className="top" aria-label={t('nav.aria') as string}>
      <div className="wrap" ref={rowRef}>
        {SECTIONS.map((id) => (
          <a key={id} href={`#${id}`} aria-current={current === id ? 'true' : undefined}>
            {t(`nav.${id}`)}
          </a>
        ))}
      </div>
    </nav>
  );
}
