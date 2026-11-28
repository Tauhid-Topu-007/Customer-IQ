import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1" });

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem("ciq_token");
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});
api.interceptors.response.use((r) => r, (err) => {
  if (err.response?.status === 401 && !err.config.url.includes("/auth/")) {
    localStorage.removeItem("ciq_token");
    window.location.assign("/login");
  }
  return Promise.reject(err);
});

export const errMsg = (e) => e.response?.data?.error || e.message || "Something went wrong";
export default api;
