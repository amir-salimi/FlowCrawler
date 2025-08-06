// Utility to suppress ResizeObserver warnings from React Flow
export const suppressResizeObserverWarnings = () => {
  // Store original error handler
  const originalError = window.onerror;
  
  window.onerror = (message, source, lineno, colno, error) => {
    // Suppress ResizeObserver warnings
    if (
      typeof message === 'string' &&
      (message.includes('ResizeObserver loop limit exceeded') ||
       message.includes('ResizeObserver loop completed with undelivered notifications'))
    ) {
      return true; // Prevent default error handling
    }
    
    // Call original error handler for other errors
    if (originalError) {
      return originalError(message, source, lineno, colno, error);
    }
    
    return false;
  };
  
  // Also handle unhandled promise rejections that might be related
  const originalUnhandledRejection = window.onunhandledrejection;
  
  window.onunhandledrejection = (event) => {
    if (
      event.reason &&
      typeof event.reason.message === 'string' &&
      event.reason.message.includes('ResizeObserver')
    ) {
      event.preventDefault();
      return true;
    }
    
    if (originalUnhandledRejection) {
      return originalUnhandledRejection(event);
    }
    
    return false;
  };
};

// Clean up function
export const restoreErrorHandlers = () => {
  window.onerror = null;
  window.onunhandledrejection = null;
}; 