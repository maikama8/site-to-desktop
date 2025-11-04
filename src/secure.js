const crypto = require('crypto');
const { machineIdSync } = require('node-machine-id');
const { app } = require('electron');

function getKey() {
  const mid = machineIdSync({ original: true });
  const salt = app.getAppPath();
  return crypto.createHash('sha256').update(mid + '::' + salt).digest();
}

function encrypt(text) {
  const iv = crypto.randomBytes(12);
  const key = getKey();
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(String(text), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString('base64');
}

function decrypt(b64) {
  try {
    const buf = Buffer.from(String(b64), 'base64');
    const iv = buf.slice(0, 12);
    const tag = buf.slice(12, 28);
    const data = buf.slice(28);
    const key = getKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
    return dec;
  } catch {
    return '';
  }
}

module.exports = { encrypt, decrypt };
