import { t } from '../i18n';
import { RichText } from './RichText';

export function HowTo({ open, onToggle }: { open: boolean; onToggle: (open: boolean) => void }) {
  const steps = t('how.steps') as string[];
  return (
    <section id="howto">
      <details
        className="card"
        id="howDetails"
        open={open}
        onToggle={(e) => {
          const next = e.currentTarget.open;
          if (next !== open) onToggle(next);
        }}
      >
        <summary>{t('how.title')}</summary>
        <div>
          <ol id="howSteps">
            {steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
          <div className="legend" aria-label={t('how.legendAria') as string}>
            <span className="cell s-d legend-item">{t('legend.done')}</span>
            <span className="cell s-m legend-item">{t('legend.minimal')}</span>
            <span className="cell s-s legend-item">{t('legend.skipped')}</span>
          </div>
          <p>
            <RichText text={t('how.note') as string} />
          </p>
        </div>
      </details>
    </section>
  );
}
