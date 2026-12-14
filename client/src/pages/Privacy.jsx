import { useT } from "../context/SettingsContext";
import LegalPage from "./LegalPage";
import { PRIVACY } from "../content/legal";

const Privacy = () => {
  const t = useT();
  return <LegalPage title={t("Privacy policy")} doc={PRIVACY} />;
};
export default Privacy;
