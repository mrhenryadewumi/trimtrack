// Phone photos are often 3-12 MB, and the server refuses requests over about
// 4.5 MB. Shrinking on the phone makes scans work and saves mobile data.

const MAX_SIDE = 1280;
const SAFE_ORIGINAL_BYTES = 3 * 1024 * 1024;

export type ScanPhoto = { dataUrl: string; mediaType: string };

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(new Error("Could not read that photo. Please try another."));
    r.readAsDataURL(file);
  });
}

function decode(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function resizePhoto(file: File): Promise<ScanPhoto> {
  const url = URL.createObjectURL(file);
  try {
    const img = await decode(url);
    if (img && img.naturalWidth && img.naturalHeight) {
      const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext("2d");
      if (ctx) {
        // Transparent PNGs would otherwise turn black as a JPEG.
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        if (dataUrl.startsWith("data:image/jpeg")) return { dataUrl, mediaType: "image/jpeg" };
      }
    }
  } finally {
    URL.revokeObjectURL(url);
  }
  // The browser couldn't open or redraw it. Send it as it is only when the
  // scanner can read the type and the server will accept the size.
  if (/^image\/(jpeg|png|webp)$/.test(file.type) && file.size <= SAFE_ORIGINAL_BYTES) {
    return { dataUrl: await readFile(file), mediaType: file.type };
  }
  throw new Error("We can't open this type of photo. Take a new one with the camera, or choose a JPG or PNG.");
}
