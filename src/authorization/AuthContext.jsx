import { createContext, useContext, useEffect, useState } from "react";
import { api, session } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [current, setCurrent] = useState(session.read);

  useEffect(() => {
    const expired = () => setCurrent(null);
    window.addEventListener("lamps91:session-expired", expired);
    return () => window.removeEventListener("lamps91:session-expired", expired);
  }, []);

  async function login(email, password) {
    const data = await api("/login", { method: "POST", body: { email, password }, auth: false });
    session.save(data);
    setCurrent(data);
  }

  function logout() {
    session.clear();
    setCurrent(null);
  }

  return (
    <AuthContext.Provider value={{ user: current?.user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
