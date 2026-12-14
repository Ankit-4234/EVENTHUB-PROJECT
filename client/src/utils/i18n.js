import ne from "../locales/ne";

// Tiny translation helper. The English text IS the key:
//   t("Host an event")  ->  "Host an event" (English) or the Nepali text.
// If a Nepali translation is missing, the English text shows instead, so a
// forgotten string never breaks the page. Use {name} for values:
//   t("Hi {name}", { name: "Ram" })
let current = "en";
export const setActiveLanguage = (lang) => {
  current = lang === "ne" ? "ne" : "en";
};
export const getLanguage = () => current;
export const t = (text, vars) => {
  const template = (current === "ne" && ne[text]) || text;
  return vars
    ? template.replace(/\{(\w+)\}/g, (_, key) => (vars[key] ?? ""))
    : template;
};
// Nepali month and day names, but normal digits (so prices and times match)
export const dateLocale = () => (current === "ne" ? "ne-NP-u-nu-latn" : "en-US");
