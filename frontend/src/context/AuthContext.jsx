// Keeps the logged-in user in one place so every page can use it
import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";
import { TOKEN_KEY } from "../services/constants";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // login account (name, email, role)
  const [profile, setProfile] = useState(null); // donor or hospital details
  const [loading, setLoading] = useState(true); // true while we check the saved token

  // When the website opens, check if the user was already logged in
  useEffect(function () {
    async function loadUser() {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/auth/me");
        setUser(response.data.user);
        setProfile(response.data.profile);
      } catch (error) {
        // Token is wrong or expired
        localStorage.removeItem(TOKEN_KEY);
      }
      setLoading(false);
    }

    loadUser();
  }, []);

  // Called by the Login page after a successful login
  function login(token, userData, profileData) {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(userData);
    setProfile(profileData);
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setProfile(null);
  }

  // Reload profile from the server (used after editing a profile)
  async function refreshProfile() {
    try {
      const response = await api.get("/auth/me");
      setUser(response.data.user);
      setProfile(response.data.profile);
    } catch (error) {
      logout();
    }
  }

  const value = { user, profile, loading, login, logout, refreshProfile };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Short way to use the context: const { user } = useAuth();
export function useAuth() {
  return useContext(AuthContext);
}
