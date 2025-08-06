import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';

// Suppress ResizeObserver warnings globally
const resizeObserverErrCb = (entries, observer) => {
  const resizeObserverErr = 'ResizeObserver loop limit exceeded';
  
  window.addEventListener('error', (e) => {
    if (e.message === resizeObserverErr || 
        e.message.includes('ResizeObserver loop completed with undelivered notifications')) {
      e.stopImmediatePropagation();
      e.preventDefault();
      return false;
    }
  });
};

// Override console.error to filter ResizeObserver warnings
const originalConsoleError = console.error;
console.error = (...args) => {
  if (args[0] && typeof args[0] === 'string' && 
      (args[0].includes('ResizeObserver') || 
       args[0].includes('loop completed with undelivered notifications'))) {
    return;
  }
  originalConsoleError(...args);
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
