import type { Catalog } from "../../types";
import type en from "../en";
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

/** Every English key needs a Bangla string, or the build fails. */
const bn: { [K in keyof typeof en]: Catalog<(typeof en)[K]> } = {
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

export default bn;
