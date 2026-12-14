import { Link } from "react-router-dom";
import { useSettings, useT } from "../context/SettingsContext";
import { FAQ } from "../content/legal";
import { CONTACT_EMAIL } from "../config";

const Faq = () => {
  const { language } = useSettings();
  const t = useT();
  const fill = (text) => text.replace("{email}", CONTACT_EMAIL);
  return (
    <div className="page form-page">
      <h1>{t("Help and FAQ")}</h1>
      <p className="page-sub">{t("Quick answers to the questions people ask most.")}</p>
      <div className="faq-list">
        {FAQ.map((item) => (
          <details key={item.q.en} className="faq-item">
            <summary>{item.q[language]}</summary>
            <p>{fill(item.a[language])}</p>
          </details>
        ))}
      </div>
      <p className="page-sub">
        {t("Still stuck?")}{" "}
        <a className="on-wall-link" href={`mailto:${CONTACT_EMAIL}`}>
          {t("Email us")}
        </a>{" "}
        · <Link className="on-wall-link" to="/privacy">{t("Privacy policy")}</Link> ·{" "}
        <Link className="on-wall-link" to="/terms">{t("Terms of use")}</Link>
      </p>
    </div>
  );
};
export default Faq;
