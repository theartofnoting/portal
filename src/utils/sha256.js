/**
 * Client-side SHA-256 integrity verifier using browser Web Crypto API.
 * Files are hashed strictly inside the user's browser — zero network upload.
 */
export async function computeFileSha256(file) {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}
