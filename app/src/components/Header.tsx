import { LANGS, type Lang, type Theme } from '../core';
import { pctText, weekRange } from '../i18n/format';
import { t } from '../i18n';

const LANG_NAMES: Record<Lang, string> = {
  en: 'English',
  ru: 'Русский',
  uk: 'Українська',
  tr: 'Türkçe',
  de: 'Deutsch',
};

export interface HeaderProps {
  lang: Lang;
  dark: boolean;
  weekStart: string;
  pct: number;
  onLang: (lang: Lang) => void;
  onTheme: (theme: Theme) => void;
}

export function Header({ lang, dark, weekStart, pct, onLang, onTheme }: HeaderProps) {
  const label = t('hdr.progress') as string;
  return (
    <header className="wrap hdr" id="top">
      <div className="hdr-top">
        <h1>Focus Week</h1>
        <div className="hdr-tools">
          <select
            id="lang-select"
            aria-label={t('lang.label') as string}
            value={lang}
            onChange={(e) => {
              const next = e.target.value;
              if ((LANGS as readonly string[]).includes(next)) onLang(next as Lang);
            }}
          >
            {LANGS.map((l) => (
              <option key={l} value={l}>
                {LANG_NAMES[l]}
              </option>
            ))}
          </select>
          <button type="button" className="btn" id="themeBtn" onClick={() => onTheme(dark ? 'light' : 'dark')}>
            {dark ? t('theme.toLight') : t('theme.toDark')}
          </button>
        </div>
      </div>
      <p className="sub">{t('app.subtitle')}</p>
      <div className="hdr-grid">
        <p className="week-range" id="weekRange">
          {weekRange(weekStart)}
        </p>
        <div className="prog">
          <div id="overallLabel">
            <span>{label}</span> <strong id="overallPct">{pctText(pct)}</strong>
          </div>
          <div
            className="bar"
            id="overallBar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-labelledby="overallLabel"
          >
            <i style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
    </header>
  );
}
