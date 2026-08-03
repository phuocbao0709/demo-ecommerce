import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App';
import { Toaster } from '@/shared/components/ui/sonner';
import { AIChatbox } from '@/shared/components/chatbox/AIChatbox';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <Toaster />
      <AIChatbox />
    </BrowserRouter>
  </StrictMode>
);
