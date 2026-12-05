import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { defaultState } from './core';
import { detectLang, setLang } from './i18n';
import { LocalStorageAdapter } from './storage';
import { createStore, StoreProvider } from './store';
import './styles/base.css';
import './styles/shell.css';

const root = document.getElementById('root');
if (root) {
  // A new user starts with the browser language. Saved data replaces it.
  const lang = detectLang();
  const store = createStore(new LocalStorageAdapter(), { initial: defaultState({ lang }) });
  void setLang(lang).then(() => {
    document.documentElement.lang = lang;
    createRoot(root).render(
      <StrictMode>
        <StoreProvider store={store}>
          <App />
        </StoreProvider>
      </StrictMode>,
    );
  });
}
