import { t } from '../i18n';
import { RichText } from './RichText';

// Titles, journals and DOIs are not translated.
interface Source {
  text: string;
  href?: string;
  /** Use the translated "Publisher page" as the link text. */
  publisher?: boolean;
}

const SOURCES: Source[] = [
  {
    text: 'Solanto MV et al. Efficacy of meta-cognitive therapy for adult ADHD. Am J Psychiatry, 2010.',
    href: 'https://doi.org/10.1176/appi.ajp.2009.09081123',
  },
  {
    text: 'Solanto MV. Cognitive-Behavioral Therapy for Adult ADHD: Targeting Executive Dysfunction. Guilford Press, 2011.',
    href: 'https://www.guilford.com/books/Cognitive-Behavioral-Therapy-for-Adult-ADHD/Mary-Solanto/9781462509638',
    publisher: true,
  },
  {
    text: 'Ostinelli EG et al. Interventions for ADHD in adults: component network meta-analysis. Lancet Psychiatry, 2025.',
    href: 'https://doi.org/10.1016/S2215-0366(24)00360-2',
  },
  {
    text: 'Liu Y et al. Meta-analysis of CBT for adult ADHD. J Affect Disord, 2026.',
    href: 'https://doi.org/10.1016/j.jad.2025.121107',
  },
  {
    text: 'Kim HH, Jung NH. Mindfulness-based interventions for adults with ADHD: meta-analysis. Medicine, 2025.',
    href: 'https://doi.org/10.1097/MD.0000000000044308',
  },
  {
    text: 'Breitwieser J, Reinelt T. Implementation intentions in children: meta-analysis. Br J Psychol, 2026.',
    href: 'https://doi.org/10.1111/bjop.70065',
  },
  {
    text: 'Solanto MV et al. Group CBT for executive self-management in college students with ADHD. J Atten Disord, 2026.',
    href: 'https://doi.org/10.1177/10870547261457678',
  },
  { text: 'Barkley RA. Taking Charge of Adult ADHD, 2nd ed. Guilford Press.' },
  { text: 'Safren SA et al. Mastering Your Adult ADHD: Client Workbook. Oxford University Press.' },
];

export function Sources() {
  return (
    <section id="sources">
      <h2>{t('src.title')}</h2>
      <div className="disclaimer">
        <RichText text={t('src.disclaimer') as string} />
      </div>
      <ul className="sources">
        {SOURCES.map((s) => (
          <li key={s.text}>
            {s.text}
            {s.href && (
              <>
                {' '}
                <a href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.publisher ? t('src.publisher') : s.href}
                </a>
              </>
            )}
          </li>
        ))}
      </ul>
      <p className="muted small">{t('src.note')}</p>
    </section>
  );
}
