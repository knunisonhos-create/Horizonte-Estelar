import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Erro inesperado ao renderizar painel.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught render error:', error);
  }

  handleRecover = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-full w-full flex items-center justify-center p-4 bg-[#070b15]/95 border border-rose-500/40 rounded-xl text-slate-100">
          <div className="max-w-sm text-center space-y-3">
            <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
            <h2 className="font-display text-2xl font-bold text-white">
              {this.props.fallbackTitle ?? 'Falha temporária de exibição'}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleRecover}
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-[18px] inline-flex items-center gap-2 cursor-pointer leading-tight"
            >
              <RotateCcw className="w-4 h-4" />
              Recuperar Visualização
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
