import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { BookRefProvider } from './contexts/BookRefContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BookRefProvider>
      <App />
    </BookRefProvider>
  </React.StrictMode>
);
