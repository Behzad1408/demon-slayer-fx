import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-screen bg-[#080403] text-white flex flex-col items-center justify-center p-6 text-center">
          <p className="text-xs uppercase tracking-[0.22em] text-[#ff7a3d] mb-2">
            Render Error
          </p>
          <h1 className="font-display text-2xl font-bold mb-4">
            Something went wrong while loading the scene.
          </h1>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 text-xs uppercase tracking-[0.2em] border border-[#ff5a1f] text-white hover:bg-[#ff5a1f]/20 transition-colors cursor-pointer"
          >
            Reload Showcase
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}