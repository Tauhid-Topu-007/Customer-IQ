import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api.js";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem("ciq_token")));

  useEffect(() => {
    if (!localStorage.getItem("ciq_token")) return;
    api.get("/auth/me").then((r) => setUser(r.data.user)).catch(() => localStorage.removeItem("ciq_token")).finally(() => setLoading(false));
  }, []);

  const finish = ({ data }) => { localStorage.setItem("ciq_token", data.token); setUser(data.user); };
  const login = (body) => api.post("/auth/login", body).then(finish);
  const register = (body) => api.post("/auth/register", body).then(finish);
  const logout = () => { localStorage.removeItem("ciq_token"); setUser(null); };

  return <Ctx.Provider value={{ user, loading, login, register, logout }}>{children}</Ctx.Provider>;
}
