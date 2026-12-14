import { useT } from "../context/SettingsContext";
import LegalPage from "./LegalPage";
import { TERMS } from "../content/legal";

const Terms = () => {
  const t = useT();
  return <LegalPage title={t("Terms of use")} doc={TERMS} />;
};
export default Terms;
