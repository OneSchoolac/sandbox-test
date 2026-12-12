import { AuthContext } from "@/context/AuthProvider";
import {
  APPLICANT_ROUTES,
  matchesRoute,
  PUBLIC_ROUTES,
} from "@/utils/settings";
import { useLocation } from "@tanstack/react-router";
import { useContext, type FC } from "react";
import ApplicantLayout from "./ApplicantLayout";
import PrivateLayout from "./PrivateLayout";
import PublicLayout from "./PublicLayout";

type LayoutProps = {
  children: React.ReactNode;
};

// Public routes always use the public shell, even for a signed-in person
// opening a join link (PRD identity/03).
const Layout: FC<LayoutProps> = ({ children }) => {
  const { isAuthenticated } = useContext(AuthContext);
  const { pathname } = useLocation();

  if (matchesRoute(pathname, APPLICANT_ROUTES)) {
    return <ApplicantLayout>{children}</ApplicantLayout>;
  }
  return isAuthenticated && !matchesRoute(pathname, PUBLIC_ROUTES) ? (
    <PrivateLayout>{children}</PrivateLayout>
  ) : (
    <PublicLayout>{children}</PublicLayout>
  );
};

export default Layout;
