import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Estándar recomendado para GCM
const TAG_LENGTH = 16;

function getDerivedKey(): Buffer {
  const secret = process.env.BACKUP_ENCRYPTION_KEY;
  if (!secret || secret.length < 16) {
    throw new Error('BACKUP_ENCRYPTION_KEY no está configurada o es demasiado corta.');
  }
  return crypto.createHash('sha256').update(secret, 'utf8').digest();
}

export interface EncryptedBackupEnvelope {
  format: 'CL_SOLUTIONS_ENCRYPTED_BACKUP';
  version: '1.0';
  algorithm: 'aes-256-gcm';
  iv: string;
  authTag: string;
  ciphertext: string;
}

export function encryptBackupPayload(payload: object): EncryptedBackupEnvelope {
  const key = getDerivedKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, { authTagLength: TAG_LENGTH });

  const plaintext = JSON.stringify(payload);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    format: 'CL_SOLUTIONS_ENCRYPTED_BACKUP',
    version: '1.0',
    algorithm: 'aes-256-gcm',
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    ciphertext: encrypted.toString('base64'),
  };
}

export function decryptBackupPayload<T>(envelope: EncryptedBackupEnvelope): T {
  if (
    !envelope ||
    envelope.format !== 'CL_SOLUTIONS_ENCRYPTED_BACKUP' ||
    envelope.algorithm !== 'aes-256-gcm' ||
    typeof envelope.iv !== 'string' ||
    typeof envelope.authTag !== 'string' ||
    typeof envelope.ciphertext !== 'string'
  ) {
    throw new Error('Formato de archivo de respaldo inválido.');
  }

  const key = getDerivedKey();
  const iv = Buffer.from(envelope.iv, 'base64');
  const authTag = Buffer.from(envelope.authTag, 'base64');
  const ciphertext = Buffer.from(envelope.ciphertext, 'base64');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, { authTagLength: TAG_LENGTH });
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return JSON.parse(decrypted.toString('utf8')) as T;
}