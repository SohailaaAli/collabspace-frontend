import { startApplication } from './app/bootstrap';

const root = document.getElementById('root');
if (root) void startApplication(root, () => import('./main'));
