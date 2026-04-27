import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/auth",
  withCredentials: true
});

let accessToken = null;

export const setAccessToken = (token) => {
  accessToken = token;
};

const getCookieValue = (name) => {
  const cookie = document.cookie
    .split("; ")
    .find((entry) =>
      entry.startsWith(`${name}=`)
    );

  return cookie
    ? decodeURIComponent(
        cookie.split("=")[1]
      )
    : null;
};

api.interceptors.request.use(
  (config) => {
    if (accessToken) {
      config.headers.Authorization =
        `Bearer ${accessToken}`;
    }

    const csrfToken =
      getCookieValue("csrfToken");

    if (csrfToken) {
      config.headers["x-csrf-token"] =
        csrfToken;
    }

    return config;
  }
);

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const originalRequest =
      err.config;

    if (!err.response || !originalRequest) {
      return Promise.reject(err);
    }

    const isUnauthorized =
      err.response.status === 401;
    const isRefreshRequest =
      originalRequest.url ===
      "/refresh-token";

    if (
      isUnauthorized &&
      !isRefreshRequest &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      try {
        const refresh =
          await api.post(
            "/refresh-token"
          );

        setAccessToken(
          refresh.data.accessToken
        );

        originalRequest.headers.Authorization =
          `Bearer ${refresh.data.accessToken}`;

        return api(originalRequest);
      } catch (refreshError) {
        setAccessToken(null);
        return Promise.reject(
          refreshError
        );
      }
    }

    return Promise.reject(err);
  }
);

export default api;
