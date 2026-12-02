import { loadStartupModule } from './startup-deadline';
import { translations } from '@/shared/translations';
import styles from './route-state.module.css';
import '@/styles/global.css';

export async function startApplication(
  root: HTMLElement,
  load: () => Promise<{ mountApp: (target: HTMLElement) => void }>,
) {
  let locale: keyof typeof translations = 'en';
  try {
    const stored = window.localStorage.getItem('collabspace.locale');
    if (stored === 'ar' || stored === 'fr') locale = stored;
  } catch {
    // Browser storage can be unavailable before the application mounts.
  }
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  const {
    working,
    routeLoadFailed,
    retry,
    routeFailureDescription,
    routeDashboard,
  } = translations[locale];
  const section = document.createElement('main');
  section.className = styles.page;
  const card = document.createElement('section');
  card.className = styles.card;
  const message = document.createElement('p');
  message.setAttribute('role', 'status');
  message.textContent = working;
  card.append(message);
  section.append(card);
  root.replaceChildren(section);
  try {
    const { mountApp } = await loadStartupModule(load);
    mountApp(root);
  } catch {
    const title = document.createElement('h1');
    title.setAttribute('role', 'alert');
    title.textContent = routeLoadFailed;
    message.removeAttribute('role');
    message.textContent = routeFailureDescription;
    const actions = document.createElement('div');
    actions.className = styles.actions;
    const reload = document.createElement('button');
    reload.type = 'button';
    reload.textContent = retry;
    reload.addEventListener('click', () => window.location.reload());
    reload.className = styles.primary;
    const dashboard = document.createElement('a');
    dashboard.href = '/';
    dashboard.className = styles.secondary;
    dashboard.textContent = routeDashboard;
    actions.append(reload, dashboard);
    card.replaceChildren(title, message, actions);
    root.replaceChildren(section);
  }
}
