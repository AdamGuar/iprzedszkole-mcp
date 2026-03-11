import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";
import { wrapper } from "axios-cookiejar-support";
import { CookieJar } from "tough-cookie";
import { UpstreamError } from "../../shared/errors.js";

export type HttpClient = {
  jar: CookieJar;
  axios: AxiosInstance;
  get<T = unknown>(path: string, config?: AxiosRequestConfig): Promise<T>;
  postJson<T = unknown>(path: string, body: unknown, config?: AxiosRequestConfig): Promise<T>;
  postForm<T = unknown>(path: string, body: URLSearchParams, config?: AxiosRequestConfig): Promise<T>;
};

export function createHttpClient(baseURL: string, timeoutMs: number): HttpClient {
  const jar = new CookieJar();
  const instance = wrapper(
    axios.create({
      baseURL,
      jar,
      withCredentials: true,
      timeout: timeoutMs,
      maxRedirects: 5,
      validateStatus: () => true,
    }),
  );

  const get = async <T>(path: string, config?: AxiosRequestConfig): Promise<T> => {
    const res = await instance.get<T>(path, config);
    if (res.status >= 500) {
      throw new UpstreamError("Upstream returned 5xx", { path, status: res.status });
    }
    return res.data;
  };

  const postJson = async <T>(path: string, body: unknown, config?: AxiosRequestConfig): Promise<T> => {
    const res = await instance.post<T>(path, body, {
      headers: {
        "Content-Type": "application/json; charset=UTF-8",
        "X-Requested-With": "XMLHttpRequest",
      },
      ...config,
    });
    if (res.status >= 500) {
      throw new UpstreamError("Upstream returned 5xx", { path, status: res.status });
    }
    return res.data;
  };

  const postForm = async <T>(path: string, body: URLSearchParams, config?: AxiosRequestConfig): Promise<T> => {
    const res = await instance.post<T>(path, body.toString(), {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      ...config,
    });
    if (res.status >= 500) {
      throw new UpstreamError("Upstream returned 5xx", { path, status: res.status });
    }
    return res.data;
  };

  return { jar, axios: instance, get, postJson, postForm };
}
