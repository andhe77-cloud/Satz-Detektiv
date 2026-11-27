import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {initPWAInstallListener} from './ui/components/PWAInstallButton.tsx';

initPWAInstallListener();
createRoot(document.getElementById('root')!).render(<App />);
