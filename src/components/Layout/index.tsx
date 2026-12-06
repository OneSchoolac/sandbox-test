import { AuthContext } from "@/context/AuthProvider";
import { matchesRoute, PUBLIC_ROUTES } from "@/utils/settings";
import { useLocation } from "@tanstack/react-router";
import { useContext, type FC } from "react";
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

  return isAuthenticated && !matchesRoute(pathname, PUBLIC_ROUTES) ? (
    <PrivateLayout>{children}</PrivateLayout>
  ) : (
    <PublicLayout>{children}</PublicLayout>
  );
};

export default Layout;
