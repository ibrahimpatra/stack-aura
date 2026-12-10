import React from 'react';

// Safety net: if a page crashes while rendering after a client-side navigation (stale deployment files, a failed data
// request...), do ONE hard reload of that URL instead of showing "Application error". A second crash shows a calm message.
const KEY = 'sa_reload_once';
export default class ErrorGuard extends React.Component {
  constructor(p) { super(p); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidUpdate(prev) { if (prev.resetKey !== this.props.resetKey && this.state.failed) this.setState({ failed: false }); }
  componentDidCatch(err) {
    try {
      const last = sessionStorage.getItem(KEY);
      if (last !== window.location.href) { sessionStorage.setItem(KEY, window.location.href); window.location.reload(); }
    } catch { /* storage blocked: just show the message below */ }
    if (typeof console !== 'undefined') console.error('[ErrorGuard]', err);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#000129', color: '#F3F4FA', textAlign: 'center', padding: 24 }}>
        <div><p style={{ fontSize: 22, marginBottom: 14 }}>Something went wrong loading this page.</p>
          <a href="/" style={{ color: '#FF5A63' }}>Back to home</a></div>
      </div>
    );
  }
}
