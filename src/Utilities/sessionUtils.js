
// Session, profile URL, role normalization, and API error helper utilities.
export function getCurrentUserFromStorage() {
  try {
    const rawUser = localStorage.getItem("its_user");
    return rawUser ? JSON.parse(rawUser) : null;
  } catch {
    return null;
  }
}

const CARTOON_AVATAR_STYLES = ["adventurer", "avataaars", "personas"];

function hashToIndex(seed, mod) {
  const s = String(seed || "");
  let h = 0;
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return mod ? h % mod : 0;
}

export function createGeneratedAvatarSeed(seedPrefix = "user") {
  const normalizedPrefix = String(seedPrefix || "user").trim().replace(/\s+/g, "-").toLowerCase();
  return `${normalizedPrefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function buildGeneratedAvatarUrl(seed) {
  const avatarSeed = String(seed || "anonymous").trim() || "anonymous";
  const style = CARTOON_AVATAR_STYLES[hashToIndex(avatarSeed, CARTOON_AVATAR_STYLES.length)];
  const params = new URLSearchParams({
    seed: avatarSeed,
    backgroundType: "gradientLinear",
    radius: "50",
  });

  return `https://api.dicebear.com/9.x/${style}/svg?${params.toString()}`;
}

export function resolveAssetUrl(value) {
  const rawValue = String(value || "").trim();
  if (!rawValue) return "";

  // Full URLs (dicebear, data URIs, blob URLs) pass through unchanged.
  if (/^(?:https?:|data:|blob:)/i.test(rawValue)) {
    return rawValue;
  }

  // Use only the server origin to avoid doubling any path already in the stored value.
  // e.g. stored value "uploads/profiles/abc.jpg" → "http://localhost:8080/uploads/profiles/abc.jpg"
  const serverOrigin = (process.env.REACT_APP_API_BASE_URL || "http://localhost:8081/uploads/profiles").replace(/\/+$/, "");
  const normalizedPath = rawValue.startsWith("/") ? rawValue : `/${rawValue}`;

  return `${serverOrigin}${normalizedPath}`;
}

// Use this in UI for profile img src.
// If the user uploaded a file, resolves its server URL.
// If no file was uploaded, falls back to a generated avatar (never shows a broken image).
export function resolveUserProfileUrl(user) {
  const storedProfile = user?.profileUrl || user?.avatarUrl || user?.profile;

  // Only treat it as an uploaded file if it is NOT already a generated dicebear avatar.
  // This avoids trying to resolve a dicebear URL from signup through the server.
  if (storedProfile && !/dicebear\.com/i.test(storedProfile)) {
    const resolved = resolveAssetUrl(storedProfile);
    if (resolved) return resolved;
  }

  // No file chosen — generate avatar from stable user identity fields.
  const seed = user?.userId ?? user?.email ?? user?.name ?? "anonymous";
  return buildGeneratedAvatarUrl(seed);
}

export function clearCurrentUserFromStorage() {
  localStorage.removeItem("its_user");
}

export function normalizeUserRole(role) {
  return String(role || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
}

export function getApiErrorMessage(error, fallbackMessage) {
  return (
    error?.response?.data?.data?.message ||
    error?.response?.data?.data?.error ||
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallbackMessage
  );
}
