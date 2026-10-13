import { Component, ErrorInfo, ReactNode } from 'react';

interface State {
  error: Error | null;
}

/**
 * Last line of defence: without this, any render error unmounts the whole app and the user
 * sees a blank page. Shows the message instead (and logs the stack to the console).
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught render error:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ maxWidth: 560, margin: '15vh auto', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
        <h1 style={{ fontSize: 20, marginBottom: 8 }}>Something went wrong</h1>
        <p style={{ color: '#666', fontSize: 14 }}>
          The app hit an unexpected error. Reloading usually fixes it; if it keeps happening, sign out and back in.
        </p>
        <pre style={{ background: '#f5f5f5', padding: 12, borderRadius: 8, fontSize: 12, overflow: 'auto' }}>
          {this.state.error.message}
        </pre>
        <button
          onClick={() => {
            localStorage.removeItem('shortlist-auth');
            localStorage.removeItem('shortlist-auth');
            window.location.assign('/login');
          }}
          style={{ marginRight: 8, padding: '8px 14px', borderRadius: 8, border: '1px solid #ccc', cursor: 'pointer' }}
        >
          Reset session
        </button>
        <button
          onClick={() => window.location.reload()}
          style={{ padding: '8px 14px', borderRadius: 8, border: 0, background: '#111', color: '#fff', cursor: 'pointer' }}
        >
          Reload
        </button>
      </div>
    );
  }
}
