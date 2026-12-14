import { Link } from "react-router-dom";
import { t } from "../utils/i18n";

const NotFound = () => (
  <div className="page form-page">
    <h1>{t("Page not found")}</h1>
    <p className="page-sub">{t("That page doesn't exist or was moved.")}</p>
    <Link className="btn-accent" to="/">
      {t("Back to events")}
    </Link>
  </div>
);
export default NotFound;
