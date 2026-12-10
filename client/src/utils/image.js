// Shrinks a photo/screenshot in the browser before it is uploaded, so phone
// screenshots (often 2-5 MB) become small JPEGs the database can hold easily.
export const MAX_QR_CHARS = 300000; // keep in sync with server/utils/images.js
export const MAX_PROOF_CHARS = 450000;
export const MAX_BG_CHARS = 600000;

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file isn't an image we can read"));
    };
    img.src = url;
  });

// Returns a data URL (JPEG) no longer than maxChars, or throws a readable error.
export const fileToDataUrl = async (file, { maxDim, maxChars }) => {
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("Please choose an image file (PNG or JPG)");
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error("That image is too big (max 15 MB)");
  }
  const img = await loadImage(file);
  for (const scale of [1, 0.75, 0.55, 0.4]) {
    const ratio = Math.min(1, (maxDim * scale) / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * ratio));
    canvas.height = Math.max(1, Math.round(img.height * ratio));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff"; // transparent PNGs get a white background
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.85, 0.7, 0.55]) {
      const url = canvas.toDataURL("image/jpeg", quality);
      if (url.length <= maxChars) return url;
    }
  }
  throw new Error("Couldn't make that image small enough. Try a smaller screenshot.");
};
