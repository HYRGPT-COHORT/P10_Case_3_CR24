
// Shared Axios client for all backend HTTP requests.
import axios from "axios";

export const axiosClient = axios.create({
  baseURL: "http://localhost:8080",
  headers: { "Content-Type": "application/json" },
});
