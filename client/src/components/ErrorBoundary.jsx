import { Component } from "react";
import { t } from "../utils/i18n";

// If a page crashes, show a friendly message instead of a blank screen.
class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.error(error);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="page form-page">
        <h1>{t("Something went wrong")}</h1>
        <p className="page-sub">
          {t("An unexpected error happened. Reloading the page usually fixes it.")}
        </p>
        <button className="btn-accent" onClick={() => window.location.reload()}>
          {t("Reload the page")}
        </button>
      </div>
    );
  }
}
export default ErrorBoundary;
