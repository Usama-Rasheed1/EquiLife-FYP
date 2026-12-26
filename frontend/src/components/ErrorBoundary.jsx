import { Component } from 'react';

/** Shows a way out if a page breaks, instead of a blank screen. */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto max-w-lg p-8">
        <h1 className="title">This page stopped working</h1>
        <p className="mb-6 mt-2 text-ink-soft">What you saved is safe. Loading the page again usually fixes it.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Load again</button>
          <a className="btn btn-secondary" href="/">Go to the home page</a>
        </div>
      </main>
    );
  }
}
