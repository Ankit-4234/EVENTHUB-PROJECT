import { Link } from "react-router-dom";
import { useT } from "../context/SettingsContext";

const SiteFooter = () => {
  const t = useT();
  return (
    <footer className="footer">
      <p>{t("EventHub, built by Ankit Wosti with the MERN stack")}</p>
      <nav className="footer-links" aria-label={t("Help and legal")}>
        <Link to="/faq">{t("Help and FAQ")}</Link>
        <Link to="/privacy">{t("Privacy policy")}</Link>
        <Link to="/terms">{t("Terms of use")}</Link>
        <Link to="/settings">{t("Settings")}</Link>
      </nav>
    </footer>
  );
};
export default SiteFooter;
