import {
  createContext,
  useEffect,
  useState
} from "react";
import api, {
  setAccessToken
} from "./api";

export const AuthContext =
  createContext();

export const AuthProvider = ({
  children
}) => {
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const res = await api.post(
          "/refresh-token"
        );

        setAccessToken(
          res.data.accessToken
        );
        setToken(res.data.accessToken);
      } catch {
        setAccessToken(null);
        setToken(null);
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, []);

  return (
    <AuthContext.Provider value={{ token, setToken, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};
