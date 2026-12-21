// Pictures uploaded by admins. Three rules from the security brief:
//   1. Only real JPEG, PNG or WebP files: the first bytes are checked, not the name or the type the
//      browser claims (a script renamed to photo.png is refused). No SVG: it can carry scripts.
//   2. At most 2 MB (multer stops reading beyond that).
//   3. Renamed: the stored name is "kd-" + 21 random characters, never the uploader's file name.
// Where they go: Cloudinary when its three settings are present (uploads signed here, with the
// secret that never leaves the server); otherwise, outside production, a folder on this computer.
import { createHash } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { nanoid } from 'nanoid';
import { HttpError } from '../lib/errors.js';

export const MAX_BYTES = 2 * 1024 * 1024;
export const NAME = /^kd-[\w-]{21}$/;
export const FILE = /^kd-[\w-]{21}\.(jpg|png|webp)$/;

// The "magic numbers" at the start of each format.
export function pictureKind(bytes) {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

export const localFolder = (env) =>
  env.NODE_ENV === 'test' ? path.join(tmpdir(), 'kadam-test-uploads') : fileURLToPath(new URL('../../.data/uploads/', import.meta.url));

// Cloudinary's signature: SHA-1 of the sorted parameters followed by the secret.
const sign = (params, secret) =>
  createHash('sha1')
    .update(Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join('&') + secret)
    .digest('hex');

export function pictureStore(env) {
  const cloud = env.CLOUDINARY_CLOUD_NAME && { name: env.CLOUDINARY_CLOUD_NAME, key: env.CLOUDINARY_API_KEY, secret: env.CLOUDINARY_API_SECRET };
  const folder = localFolder(env);
  const off = () => new HttpError(503, 'Picture uploads are not set up on this server.');

  async function cloudCall(action, params, file) {
    const signed = { ...params, timestamp: Math.floor(Date.now() / 1000) };
    const form = new FormData();
    for (const [key, value] of Object.entries(signed)) form.append(key, String(value));
    form.append('api_key', cloud.key);
    form.append('signature', sign(signed, cloud.secret));
    if (file) form.append('file', file);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud.name}/image/${action}`, { method: 'POST', body: form, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`Cloudinary ${action} answered ${res.status}`); // becomes a plain 500
    return res.json();
  }

  return {
    mode: cloud ? 'cloudinary' : env.NODE_ENV === 'production' ? 'off' : 'local',
    folder,

    // Returns the address to show the picture at.
    async save(bytes) {
      const kind = pictureKind(bytes);
      if (!kind) throw new HttpError(415, 'Use a JPEG, PNG or WebP picture.');
      const name = `kd-${nanoid()}`;
      if (cloud) {
        const done = await cloudCall('upload', { folder: 'kadam', public_id: name, overwrite: 'false' }, new Blob([bytes], { type: `image/${kind === 'jpg' ? 'jpeg' : kind}` }));
        return done.secure_url;
      }
      if (env.NODE_ENV === 'production') throw off();
      await mkdir(folder, { recursive: true });
      await writeFile(path.join(folder, `${name}.${kind}`), bytes, { flag: 'wx' });
      return `/api/uploads/${name}.${kind}`;
    },

    // `name` is the "kd-..." part of a stored address. A picture already gone is not an error.
    async remove(url) {
      const file = url.split('/').pop();
      const name = file.replace(/\.(jpg|png|webp)$/, '');
      if (!NAME.test(name)) return;
      if (cloud) return cloudCall('destroy', { public_id: `kadam/${name}` });
      await unlink(path.join(folder, file)).catch(() => {});
    },
  };
}
