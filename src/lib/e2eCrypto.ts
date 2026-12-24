const STORAGE_PREFIX = 'ashutosh_e2e_v1_';

export interface IdentityKeyBundle {
  publicKey: CryptoKey;
  privateKey: CryptoKey;
  publicKeyJwkString: string;
}

interface StoredIdentityKeys {
  publicJwk: JsonWebKey;
  privateJwk: JsonWebKey;
}

interface WrappedKeyEnvelope {
  v: 1;
  iv: string;
  ct: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
}

export async function getOrCreateIdentityKeyPair(
  uid: string
): Promise<IdentityKeyBundle> {
  const storageKey = `${STORAGE_PREFIX}${uid}`;
  try {
    const existingRaw = localStorage.getItem(storageKey);
    if (existingRaw) {
      const parsed = JSON.parse(existingRaw) as StoredIdentityKeys;
      if (parsed?.publicJwk && parsed?.privateJwk) {
        const publicKey = await crypto.subtle.importKey(
          'jwk',
          parsed.publicJwk,
          { name: 'ECDH', namedCurve: 'P-256' },
          true,
          []
        );
        const privateKey = await crypto.subtle.importKey(
          'jwk',
          parsed.privateJwk,
          { name: 'ECDH', namedCurve: 'P-256' },
          true,
          ['deriveKey']
        );
        return {
          publicKey,
          privateKey,
          publicKeyJwkString: JSON.stringify(parsed.publicJwk),
        };
      }
    }
  } catch {
    // Fall through to regenerate fresh device identity keys
  }

  const pair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveKey']
  );

  const publicJwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const privateJwk = await crypto.subtle.exportKey('jwk', pair.privateKey);

  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ publicJwk, privateJwk } satisfies StoredIdentityKeys)
    );
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }

  return {
    publicKey: pair.publicKey,
    privateKey: pair.privateKey,
    publicKeyJwkString: JSON.stringify(publicJwk),
  };
}

export async function generateAesThreadKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

async function deriveEcdhWrappingKey(
  myPrivateKey: CryptoKey,
  peerPublicKeyJwkString: string
): Promise<CryptoKey> {
  const peerJwk = JSON.parse(peerPublicKeyJwkString) as JsonWebKey;
  const peerPublicKey = await crypto.subtle.importKey(
    'jwk',
    peerJwk,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );
  return crypto.subtle.deriveKey(
    { name: 'ECDH', public: peerPublicKey },
    myPrivateKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function wrapAesKeyWithEcdh(
  aesKey: CryptoKey,
  myPrivateKey: CryptoKey,
  peerPublicKeyJwkString: string
): Promise<string> {
  const wrappingKey = await deriveEcdhWrappingKey(
    myPrivateKey,
    peerPublicKeyJwkString
  );
  const rawAes = new Uint8Array(await crypto.subtle.exportKey('raw', aesKey));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    wrappingKey,
    toArrayBuffer(rawAes)
  );
  const envelope: WrappedKeyEnvelope = {
    v: 1,
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(encrypted)),
  };
  return JSON.stringify(envelope);
}

export async function unwrapAesKeyWithEcdh(
  wrappedString: string,
  myPrivateKey: CryptoKey,
  peerPublicKeyJwkString: string
): Promise<CryptoKey> {
  const envelope = JSON.parse(wrappedString) as WrappedKeyEnvelope;
  const wrappingKey = await deriveEcdhWrappingKey(
    myPrivateKey,
    peerPublicKeyJwkString
  );
  const iv = base64ToBytes(envelope.iv);
  const ct = base64ToBytes(envelope.ct);
  const rawAes = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    wrappingKey,
    toArrayBuffer(ct)
  );
  return crypto.subtle.importKey(
    'raw',
    rawAes,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

async function derivePassphraseKey(
  passphrase: string,
  saltBytes: Uint8Array
): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(saltBytes),
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function wrapAesKeyWithPassphrase(
  aesKey: CryptoKey,
  passphrase: string
): Promise<{ wrappedKey: string; salt: string }> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const wrappingKey = await derivePassphraseKey(passphrase, salt);
  const rawAes = new Uint8Array(await crypto.subtle.exportKey('raw', aesKey));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    wrappingKey,
    toArrayBuffer(rawAes)
  );
  const envelope: WrappedKeyEnvelope = {
    v: 1,
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(encrypted)),
  };
  return {
    wrappedKey: JSON.stringify(envelope),
    salt: bytesToBase64(salt),
  };
}

export async function unwrapAesKeyWithPassphrase(
  wrappedString: string,
  saltBase64: string,
  passphrase: string
): Promise<CryptoKey> {
  const envelope = JSON.parse(wrappedString) as WrappedKeyEnvelope;
  const salt = base64ToBytes(saltBase64);
  const wrappingKey = await derivePassphraseKey(passphrase, salt);
  const iv = base64ToBytes(envelope.iv);
  const ct = base64ToBytes(envelope.ct);
  const rawAes = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    wrappingKey,
    toArrayBuffer(ct)
  );
  return crypto.subtle.importKey(
    'raw',
    rawAes,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

export async function encryptPayload(
  aesKey: CryptoKey,
  plaintext: string
): Promise<{ ciphertext: string; iv: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    aesKey,
    encoded
  );
  return {
    ciphertext: bytesToBase64(new Uint8Array(encrypted)),
    iv: bytesToBase64(iv),
  };
}

export async function decryptPayload(
  aesKey: CryptoKey,
  ciphertextB64: string,
  ivB64: string
): Promise<string> {
  const iv = base64ToBytes(ivB64);
  const ct = base64ToBytes(ciphertextB64);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    aesKey,
    toArrayBuffer(ct)
  );
  return new TextDecoder().decode(decrypted);
}

export async function computeSafetyCode(
  jwkA: string,
  jwkB?: string
): Promise<string> {
  const parts = [jwkA, jwkB ?? ''].filter(Boolean).sort().join('|');
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(parts)
  );
  const bytes = new Uint8Array(digest);
  const groups: string[] = [];
  for (let i = 0; i < 24; i += 2) {
    const val = ((bytes[i] << 8) | bytes[i + 1]) % 10000;
    groups.push(val.toString().padStart(4, '0'));
  }
  return groups.join(' ');
}

export async function compressImageToDataUrl(
  file: File,
  maxDimension = 960,
  maxDataUrlLength = 260000
): Promise<{ dataUrl: string; mimeType: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to decode selected image'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }
    ctx.drawImage(img, 0, 0, width, height);

    let quality = 0.8;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > maxDataUrlLength && quality > 0.35) {
      quality -= 0.12;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (dataUrl.length > 420000) {
      throw new Error(
        'Image is too large even after compression. Please pick a smaller photo.'
      );
    }

    return { dataUrl, mimeType: 'image/jpeg' };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  return bytesToBase64(new Uint8Array(buffer));
}

export function base64ToBlobUrl(base64: string, mimeType: string): string {
  const bytes = base64ToBytes(base64);
  const blob = new Blob([toArrayBuffer(bytes)], { type: mimeType });
  return URL.createObjectURL(blob);
}
