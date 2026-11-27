import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Ocurrió un error inesperado.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary capturó un error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      let parsedOperation: string | null = null;
      let parsedPath: string | null = null;
      let parsedRawError = this.state.errorMessage;

      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed && typeof parsed === 'object' && 'error' in parsed) {
          parsedRawError = String(parsed.error);
          parsedOperation = parsed.operationType ? String(parsed.operationType) : null;
          parsedPath = parsed.path ? String(parsed.path) : null;
        }
      } catch {
        // No es JSON de FirestoreErrorInfo
      }

      return (
        <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-neutral-800 bg-[#0A0A0A] p-8 space-y-6">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-widest text-neutral-400">Aviso del sistema</p>
              <h1 className="text-2xl font-semibold tracking-tight">No se pudo completar la operación</h1>
            </div>
            <p className="text-sm text-neutral-300 leading-relaxed break-words">{parsedRawError}</p>
            {(parsedOperation || parsedPath) && (
              <div className="text-xs text-neutral-400 border-t border-neutral-800 pt-4 space-y-1 font-mono">
                {parsedOperation && <div>Operación: {parsedOperation}</div>}
                {parsedPath && <div>Ruta: {parsedPath}</div>}
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.href = '/';
              }}
              className="px-5 py-2.5 bg-white text-black text-sm font-medium hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              Volver al inicio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
