import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null; info: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null, info: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Orange3 Web Render Error:', error, info);
    this.setState({ info: info.componentStack || '' });
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24, fontFamily: 'monospace', background: '#fff5f5', color: '#991b1b', height: '100vh', overflow: 'auto' }}>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Orange3 Web Runtime Error</h2>
          <pre style={{ whiteSpace: 'pre-wrap', marginTop: 12, fontSize: 13 }}>{this.state.error.message}</pre>
          <pre style={{ whiteSpace: 'pre-wrap', marginTop: 12, fontSize: 11, color: '#444' }}>{this.state.error.stack}</pre>
          <pre style={{ whiteSpace: 'pre-wrap', marginTop: 12, fontSize: 11, color: '#666' }}>{this.state.info}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
