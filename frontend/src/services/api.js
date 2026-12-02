// One Axios object used by all pages to talk to the backend
import axios from "axios";
import { TOKEN_KEY } from "./constants";

const serverUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";

const api = axios.create({
  baseURL: serverUrl + "/api",
});

// Before every request, add the login token (if the user is logged in)
api.interceptors.request.use(function (config) {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = "Bearer " + token;
  }
  return config;
});

// Gets a readable message from an Axios error
export function getErrorMessage(error) {
  if (error.response && error.response.data && error.response.data.message) {
    return error.response.data.message;
  }
  if (error.request) {
    return "Cannot reach the server. Please check your internet or try again later.";
  }
  return "Something went wrong. Please try again.";
}

// Gets field errors sent by the backend, like { email: "Email is already registered" }
export function getFieldErrors(error) {
  if (error.response && error.response.data && error.response.data.errors) {
    return error.response.data.errors;
  }
  return {};
}

// Builds the full address of an uploaded file, like a profile photo
export function fileUrl(path) {
  if (!path) return "";
  return serverUrl + "/" + path;
}

export default api;
