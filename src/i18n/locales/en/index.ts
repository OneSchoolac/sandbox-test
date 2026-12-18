import account from "./account";
import attendance from "./attendance";
import admission from "./admission";
import auth from "./auth";
import common from "./common";
import family from "./family";
import messages from "./messages";
import notices from "./notices";
import results from "./results";
import resultPolicy from "./resultPolicy";
import settings from "./settings";
import publicPages from "./public";

/** English is the source catalog and the fallback (i18n spec §Frontend). */
const en = {
  common,
  account,
  auth,
  public: publicPages,
  admission,
  results,
  resultPolicy,
  notices,
  messages,
  settings,
  family,
  attendance,
};

export default en;
