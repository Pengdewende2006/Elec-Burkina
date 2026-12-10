/**
 * Compression d'image côté client avant l'envoi vers Cloudinary.
 *
 * Objectif : une photo prise au téléphone pèse 3 à 8 Mo. Sur le réseau
 * burkinabè (3G/2G), l'envoyer telle quelle est très long et coûteux.
 * On la redimensionne à 1600 px max et on la réencode en JPEG qualité 82 %
 * (≈ 150–300 Ko), sans dégrader visiblement une publication.
 */

const MAX_SIZE = 1600;
const QUALITY = 0.82;

// Espace Cloudinary public utilisé pour les photos de l'application
// (publications, et désormais photos jointes aux demandes).
const CLOUDINARY_CLOUD = "doqq7quf4";
const CLOUDINARY_UPLOAD_PRESET = "elec_burkina";

async function chargerBitmap(file) {
  if (typeof createImageBitmap === "function") {
    try {
      // Respecte l'orientation EXIF des photos de téléphone.
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      try {
        return await createImageBitmap(file);
      } catch {
        /* continue vers la méthode <img> */
      }
    }
  }

  // Repli pour les navigateurs / WebView sans createImageBitmap.
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image illisible"));
    };
    img.src = url;
  });
}

export async function compressImage(file) {
  if (!file || !file.type || !file.type.startsWith("image/")) return file;

  let bitmap;
  try {
    bitmap = await chargerBitmap(file);
  } catch {
    return file;
  }

  const largeur = bitmap.width;
  const hauteur = bitmap.height;
  if (!largeur || !hauteur) return file;

  const echelle = Math.min(1, MAX_SIZE / Math.max(largeur, hauteur));
  const cibleL = Math.max(1, Math.round(largeur * echelle));
  const cibleH = Math.max(1, Math.round(hauteur * echelle));

  const canvas = document.createElement("canvas");
  canvas.width = cibleL;
  canvas.height = cibleH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, cibleL, cibleH);
  if (typeof bitmap.close === "function") bitmap.close();

  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", QUALITY)
  );

  // Si la compression n'apporte rien (petite image déjà optimisée), on garde
  // le fichier d'origine.
  if (!blob || blob.size >= file.size) return file;

  const nom = (file.name || "photo").replace(/\.[^.]+$/, "") + ".jpg";
  return new File([blob], nom, { type: "image/jpeg", lastModified: Date.now() });
}

/**
 * Envoie une image vers Cloudinary et renvoie son URL publique.
 */
export async function uploadImage(file) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  formData.append("cloud_name", CLOUDINARY_CLOUD);
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`,
    { method: "POST", body: formData }
  );
  if (!res.ok) throw new Error("Upload échoué");
  const data = await res.json();
  if (!data.secure_url) throw new Error("URL absente");
  return data.secure_url;
}

/**
 * Compresse puis envoie une photo. Renvoie son URL publique.
 */
export async function uploadPhoto(file) {
  const optimisee = await compressImage(file);
  return uploadImage(optimisee);
}
