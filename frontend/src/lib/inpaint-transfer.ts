// Shared mechanism for sending an image into the Dashboard's Inpaint canvas
// from anywhere in the app (Generate tab, My Images, Samples).
// We use sessionStorage as a simple cross-route handoff that survives a route
// change. The Dashboard reads + clears the key on mount or when the inpaint
// tab activates.

const KEY = "tv-inpaint-source";

export function stageInpaintSource(dataUrlOrHttp: string) {
  try {
    sessionStorage.setItem(KEY, dataUrlOrHttp);
  } catch {
    /* ignore */
  }
}

export function consumeInpaintSource(): string | null {
  try {
    const v = sessionStorage.getItem(KEY);
    if (v) sessionStorage.removeItem(KEY);
    return v;
  } catch {
    return null;
  }
}

// Convert a URL to a base64 data URL by drawing onto a canvas
// This works for same-origin static files served by the backend
export async function urlToDataUrl(url: string): Promise<string> {
  if (url.startsWith("data:")) return url;
  return new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width  = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext("2d")!.drawImage(img, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => {
      // Fallback: return URL directly if canvas fails
      resolve(url);
    };
    img.src = url + "?t=" + Date.now(); // cache-bust
  });
}