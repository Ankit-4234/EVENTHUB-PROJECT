import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { t } from "../utils/i18n";

// On every page change: jump back to the top and set the browser tab title.
// (The event page sets its own title once the event has loaded.)
const TITLES = {
  "/login": "Log in",
  "/register": "Sign up",
  "/dashboard": "Dashboard",
  "/settings": "Settings",
  "/faq": "Help and FAQ",
  "/privacy": "Privacy policy",
  "/terms": "Terms of use",
  "/notifications": "Notifications",
  "/messages": "Messages",
  "/create": "Host an event",
  "/admin": "Admin",
};
const RouteEffects = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
    if (pathname.startsWith("/events/")) return;
    document.title = TITLES[pathname]
      ? `${t(TITLES[pathname])} | EventHub`
      : "EventHub: find something to go to";
  }, [pathname, hash]);
  return null;
};
export default RouteEffects;
