export function buildQuizWsUrl(channelCode, token) {
  let wsBase = import.meta.env.VITE_WEBSOCKET_URL;
  if (!wsBase) {
    const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:8080/";
    wsBase = apiUrl.replace(/^http/i, "ws");
  }
  const cleanBase = wsBase.replace(/\/+$/, "");
  const params = new URLSearchParams({
    channel_code: channelCode,
    token: token || "",
  });
  return `${cleanBase}/ws?${params.toString()}`;
}
