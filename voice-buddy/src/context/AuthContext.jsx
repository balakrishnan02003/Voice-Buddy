import { createContext, useContext, useEffect, useState } from "react";
import { api, setSessionExpiredHandler } from "../api";

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  // undefined = still asking the server whether we are signed in
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    setSessionExpiredHandler(() => setUser(null));
    api.me().then((data) => setUser(data.user)).catch(() => setUser(null));
  }, []);

  const signup = async (details) => setUser((await api.signup(details)).user);
  const login = async (details) => setUser((await api.login(details)).user);
  const logout = async () => {
    await api.logout();
    localStorage.removeItem("currentConversationId");
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, signup, login, logout }}>{children}</AuthContext.Provider>;
};
