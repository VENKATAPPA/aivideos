import axios from "axios";

const api = axios.create({
  baseURL:        process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api",
  withCredentials: true,
  timeout:        30_000,
});

let _accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  _accessToken = token;
}

api.interceptors.request.use(config => {
  if (_accessToken) {
    config.headers.Authorization = `Bearer ${_accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  res => res,
  async error => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const { data } = await axios.post(
          `${original.baseURL ?? ""}/auth/refresh`,
          {},
          { withCredentials: true }
        );
        _accessToken = data.data.accessToken;
        original.headers.Authorization = `Bearer ${_accessToken}`;
        return api(original);
      } catch {
        _accessToken = null;
        window.location.href = "/auth/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
