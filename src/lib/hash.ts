import bcrypt from 'bcryptjs';

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  // Try bcrypt first (modern passwords)
  try {
    const isBcrypt = await bcrypt.compare(password, hash);
    if (isBcrypt) return true;
  } catch {
    // Not a bcrypt hash, fall through
  }

  // Fallback: legacy SHA-256 hash for older accounts
  const encoder = new TextEncoder();
  const data = encoder.encode(password + '__ferreteria_salt__');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const sha256Hash = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  return sha256Hash === hash;
}
