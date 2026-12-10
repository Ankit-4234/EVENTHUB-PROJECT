// Validation for images sent as data URLs (payment QR and payment screenshots).
// The website shrinks images before sending; this is the server-side safety net.
export const MAX_QR_CHARS = 300_000;
export const MAX_PROOF_CHARS = 450_000;
export const MAX_BG_CHARS = 600_000; // event page background

const SIGNATURES = {
  "image/png": (b) =>
    b.length >= 4 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  "image/jpeg": (b) =>
    b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/webp": (b) =>
    b.length >= 12 &&
    b.toString("ascii", 0, 4) === "RIFF" &&
    b.toString("ascii", 8, 12) === "WEBP",
};

// Returns an error message, or null when the image is fine.
export const validateImageDataUrl = (value, maxChars) => {
  if (typeof value !== "string" || !value) return "No image was attached";
  if (value.length > maxChars) return "The image is too large";
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(
    value,
  );
  if (!match) return "Only PNG, JPG or WebP images are allowed";
  const head = Buffer.from(match[2].slice(0, 64), "base64");
  if (!SIGNATURES[match[1]](head)) return "That file isn't a valid image";
  return null;
};
