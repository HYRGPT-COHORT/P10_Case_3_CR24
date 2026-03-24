// Auth service layer that calls login/signup APIs.
import { axiosClient } from "../api/axiosClient";

export async function loginUser(credentials, config) {
  const response = await axiosClient.post("/api/users/login", credentials, config);
  return response.data?.user ?? response.data?.data ?? response.data;
}

export async function registerUser(formData, config) {
  const response = await axiosClient.post("/api/users", formData, {
    ...config,
    headers: {
      ...(config?.headers || {}),
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data?.data ?? response.data;
}
