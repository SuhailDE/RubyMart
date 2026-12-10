import { BrowserRouter } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastProvider } from './context/ToastContext';
import { StoreProvider } from './context/StoreContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <StoreProvider>
            <AppRoutes />
          </StoreProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
