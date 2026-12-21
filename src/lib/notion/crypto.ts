import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// Notion 토큰 암호화(AES-256-GCM). 형식: base64(iv | authTag | 암호문)
function key() {
  const secret = process.env.NOTION_TOKEN_ENCRYPTION_KEY;
  if (!secret) throw new Error("NOTION_TOKEN_ENCRYPTION_KEY 환경변수가 설정되지 않았습니다.");
  return createHash("sha256").update(secret).digest();
}

export function encrypt(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}

export function decrypt(encoded: string) {
  const buf = Buffer.from(encoded, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key(), buf.subarray(0, 12), { authTagLength: 16 });
  decipher.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString("utf8");
}
