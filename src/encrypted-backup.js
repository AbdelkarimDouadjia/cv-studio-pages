const encoder = new TextEncoder();
const magic = encoder.encode('CVB1');
const headerSize = 32;
export const backupLimit = 20 * 1024 * 1024;

export function isEncryptedBackup(bytes) {
  return bytes.length >= headerSize + 16 && magic.every((byte, i) => bytes[i] === byte);
}

async function backupKey(passphrase, salt) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2', hash:'SHA-256', salt, iterations:600_000}, material,
    {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
}

export async function encryptBackup(snapshot, passphrase) {
  if (passphrase.length < 16) throw new Error('Use a passphrase of at least 16 characters.');
  const plaintext = encoder.encode(JSON.stringify(snapshot));
  if (plaintext.length + headerSize + 16 > backupLimit) throw new Error('This backup exceeds the 20 MB limit.');
  const ciphertext = new Uint8Array(plaintext.length + headerSize + 16);
  ciphertext.set(magic);
  const salt = crypto.getRandomValues(ciphertext.subarray(4,20));
  const iv = crypto.getRandomValues(ciphertext.subarray(20,headerSize));
  const key = await backupKey(passphrase, salt);
  ciphertext.set(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, plaintext)), headerSize);
  return ciphertext;
}

export async function decryptBackup(bytes, passphrase) {
  if (!isEncryptedBackup(bytes) || bytes.length > backupLimit) throw new Error('Invalid encrypted CV Studio backup.');
  const key = await backupKey(passphrase, bytes.subarray(4,20));
  let plaintext;
  try {
    plaintext = await crypto.subtle.decrypt({name:'AES-GCM', iv:bytes.subarray(20,headerSize)}, key, bytes.subarray(headerSize));
  } catch {
    throw new Error('Incorrect passphrase or damaged backup.');
  }
  return JSON.parse(new TextDecoder().decode(plaintext), (key,value) => {
    if (['__proto__','constructor','prototype'].includes(key)) throw new Error('Invalid backup.');
    return value;
  });
}
