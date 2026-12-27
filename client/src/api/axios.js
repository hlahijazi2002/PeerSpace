import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_BASEURL,
  timeout: 60000,
});

// Use the message sent by the server (for example "Your account has been suspended")
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.data?.message) error.message = error.response.data.message;
    return Promise.reject(error);
  },
);

export default api;
