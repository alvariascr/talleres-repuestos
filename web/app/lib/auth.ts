export const TOKEN_KEY = "tr_token_v1";

export function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function isLoggedIn() {
  return !!getToken();
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}
