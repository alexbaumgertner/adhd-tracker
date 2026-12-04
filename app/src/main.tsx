import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { detectLang, setLang } from './i18n';
import './styles/base.css';

const root = document.getElementById('root');
if (root) {
  const lang = detectLang();
  void setLang(lang).then(() => {
    document.documentElement.lang = lang;
    createRoot(root).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  });
}
