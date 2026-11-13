import { createRoot } from 'react-dom/client';
export const mount = (el: JSX.Element) => createRoot(document.getElementById('root')!).render(el);
