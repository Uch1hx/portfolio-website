import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { GOATCOUNTER_CODE } from './config.js';

createRoot(document.getElementById('root')).render(<App />);

// Private analytics: only loads when a code is set and the page is on the real site
// (not on your own computer while testing).
const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
if (GOATCOUNTER_CODE && !local) {
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`;
  document.body.appendChild(s);
}
