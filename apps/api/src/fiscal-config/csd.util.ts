/**
 * Utilities for processing Mexican CSD (Certificado de Sello Digital) files.
 *
 * Uses node-forge for DER→PEM conversion, certificate parsing and
 * private-key password validation, keeping everything in memory
 * (never touches the filesystem).
 */
import * as forge from 'node-forge';
import {
  BadRequestException,
  UnprocessableEntityException,
} from '@nestjs/common';

export interface CsdInfo {
  cerPem: string;
  keyPem: string;
  serialNumber: string;
  validUntil: Date;
}

/**
 * Converts a DER-encoded buffer to a PEM string with the given label.
 */
function derToPem(der: Buffer, label: string): string {
  const b64 = der.toString('base64');
  const lines = b64.match(/.{1,64}/g)?.join('\n') ?? b64;
  return `-----BEGIN ${label}-----\n${lines}\n-----END ${label}-----\n`;
}

/**
 * Validates and extracts CSD information.
 *
 * @param cerBuffer  Raw bytes of the .cer file (DER format)
 * @param keyBuffer  Raw bytes of the .key file (DER-encoded PKCS#8 encrypted)
 * @param password   Password to decrypt the private key
 */
export function processCsd(
  cerBuffer: Buffer,
  keyBuffer: Buffer,
  password: string,
): CsdInfo {
  // ── 1. Convert .cer DER → PEM and parse certificate ──────────────────────
  const cerPem = derToPem(cerBuffer, 'CERTIFICATE');

  let cert: forge.pki.Certificate;
  try {
    cert = forge.pki.certificateFromPem(cerPem);
  } catch {
    throw new BadRequestException(
      'El archivo .cer no es un certificado válido',
    );
  }

  // ── 2. Check certificate validity ─────────────────────────────────────────
  const now = new Date();
  const notBefore = cert.validity.notBefore;
  const notAfter = cert.validity.notAfter;

  if (now < notBefore) {
    throw new UnprocessableEntityException(
      'El certificado aún no es válido (notBefore en el futuro)',
    );
  }
  if (now > notAfter) {
    throw new UnprocessableEntityException(
      `El certificado venció el ${notAfter.toISOString()}`,
    );
  }

  // ── 3. Decrypt .key (DER PKCS#8 encrypted) ───────────────────────────────
  // The SAT delivers the .key as a DER-encoded EncryptedPrivateKeyInfo (PKCS#8).
  // Convert to PEM so forge can decrypt it.
  const keyPemEncrypted = derToPem(keyBuffer, 'ENCRYPTED PRIVATE KEY');

  let privateKey: forge.pki.PrivateKey;
  try {
    privateKey = forge.pki.decryptRsaPrivateKey(keyPemEncrypted, password);
  } catch {
    throw new BadRequestException(
      'No se pudo descifrar el archivo .key — contraseña incorrecta o formato no soportado',
    );
  }

  if (!privateKey) {
    throw new BadRequestException(
      'Contraseña incorrecta para el archivo .key',
    );
  }

  // ── 4. Verify .cer and .key correspond to the same key pair ──────────────
  const certPublicKey = cert.publicKey as forge.pki.rsa.PublicKey;
  const privKey = privateKey as forge.pki.rsa.PrivateKey;

  if (certPublicKey.n.toString(16) !== privKey.n.toString(16)) {
    throw new UnprocessableEntityException(
      'El certificado (.cer) y la llave privada (.key) no corresponden al mismo par de claves',
    );
  }

  // ── 5. Convert decrypted private key to unencrypted PEM ──────────────────
  const keyPem = forge.pki.privateKeyToPem(privateKey);

  // ── 6. Extract serial number ──────────────────────────────────────────────
  // forge stores the serial as a hex string; SAT serials are decimal numbers.
  const serialHex = cert.serialNumber;
  // Convert hex → decimal string (BigInt handles arbitrarily large serials)
  const serialNumber = BigInt(`0x${serialHex}`).toString(10);

  return {
    cerPem,
    keyPem,
    serialNumber,
    validUntil: notAfter,
  };
}
