import { useAuth } from "@/hooks/useAuth";
import { createContext } from "react";

export type AuthContextType = ReturnType<typeof useAuth>;

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

type AuthProviderProps = {
  children: React.ReactNode;
};

const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const authValues = useAuth();

  return (
    <AuthContext.Provider value={authValues}>{children}</AuthContext.Provider>
  );
};

export { AuthContext, AuthProvider };
