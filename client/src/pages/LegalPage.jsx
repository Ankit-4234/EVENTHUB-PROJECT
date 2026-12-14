import { useSettings } from "../context/SettingsContext";
import { CONTACT_EMAIL } from "../config";

// Shared layout for the Privacy policy and Terms of use pages
const LegalPage = ({ title, doc }) => {
  const { language } = useSettings();
  const fill = (text) => text.replace("{email}", CONTACT_EMAIL);
  return (
    <div className="page form-page">
      <h1>{title}</h1>
      <p className="page-sub">{doc.updated[language]}</p>
      <article className="legal sheet">
        {doc.sections.map((section, index) => (
          <section key={section.h.en}>
            <h2>
              {index + 1}. {section.h[language]}
            </h2>
            {section.p?.[language].map((paragraph) => (
              <p key={paragraph}>{fill(paragraph)}</p>
            ))}
            {section.list && (
              <ul>
                {section.list[language].map((entry) => (
                  <li key={entry}>{fill(entry)}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </article>
    </div>
  );
};
export default LegalPage;
