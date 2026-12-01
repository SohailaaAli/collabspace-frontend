import { loadStartupModule } from './startup-deadline';

const copy = {
  en: ['Please wait…', 'This page could not be opened.', 'Try again'],
  ar: ['يرجى الانتظار…', 'تعذّر فتح هذه الصفحة.', 'حاول مجددًا'],
  fr: ['Veuillez patienter…', 'Impossible d’ouvrir cette page.', 'Réessayer'],
};

export async function startApplication(
  root: HTMLElement,
  load: () => Promise<{ mountApp: (target: HTMLElement) => void }>,
) {
  let locale: keyof typeof copy = 'en';
  try {
    const stored = window.localStorage.getItem('collabspace.locale');
    if (stored === 'ar' || stored === 'fr') locale = stored;
  } catch {
    // Browser storage can be unavailable before the application mounts.
  }
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  const [loading, failure, retry] = copy[locale];
  const section = document.createElement('main');
  const message = document.createElement('p');
  message.setAttribute('role', 'status');
  message.textContent = loading;
  section.append(message);
  root.replaceChildren(section);
  try {
    const { mountApp } = await loadStartupModule(load);
    mountApp(root);
  } catch {
    message.setAttribute('role', 'alert');
    message.textContent = failure;
    const reload = document.createElement('button');
    reload.type = 'button';
    reload.textContent = retry;
    reload.addEventListener('click', () => window.location.reload());
    section.append(reload);
    root.replaceChildren(section);
  }
}
