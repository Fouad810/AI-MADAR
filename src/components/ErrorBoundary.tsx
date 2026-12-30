import React from "react";

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="p-8 text-center" dir="rtl">
          حدث خطأ في التشغيل: {this.state.error.message}
        </div>
      );
    }
    return this.props.children;
  }
}
