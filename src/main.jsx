import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { WagmiProvider } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RainbowKitProvider, darkTheme, lightTheme } from '@rainbow-me/rainbowkit';
import { wagmiConfig } from './lib/wagmi';
import { ToastProvider } from './components/ToastProvider';
import App from './App';

import '@rainbow-me/rainbowkit/styles.css';
import './index.css';

// Apply saved theme before render to avoid flash
const savedTheme = localStorage.getItem('lendfi-theme') || 'dark';
document.documentElement.setAttribute('data-theme', savedTheme);

const queryClient = new QueryClient();

function RainbowWrapper({ children }) {
  const [theme, setTheme] = React.useState(
    localStorage.getItem('lendfi-theme') || 'dark'
  );

  React.useEffect(() => {
    const observer = new MutationObserver(() => {
      const current = document.documentElement.getAttribute('data-theme');
      setTheme(current || 'dark');
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  const rbkTheme = theme === 'light'
    ? lightTheme({
        accentColor: '#2563eb',
        accentColorForeground: '#ffffff',
        borderRadius: 'medium',
        fontStack: 'system',
      })
    : darkTheme({
        accentColor: '#63b3ed',
        accentColorForeground: '#080a0e',
        borderRadius: 'medium',
        fontStack: 'system',
      });

  return (
    <RainbowKitProvider theme={rbkTheme}>
      {children}
    </RainbowKitProvider>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowWrapper>
          <BrowserRouter>
            <ToastProvider>
              <App />
            </ToastProvider>
          </BrowserRouter>
        </RainbowWrapper>
      </QueryClientProvider>
    </WagmiProvider>
  </React.StrictMode>
);