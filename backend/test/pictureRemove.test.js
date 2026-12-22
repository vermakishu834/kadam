// A picture file that cannot be deleted from storage must not turn a saved change into a 500 (step 6.7).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { useDatabase, PASSWORD } from './helpers.js';
import { createApp } from '../src/app.js';
import { readEnv } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { Product } from '../src/models/Product.js';

useDatabase();

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

test('removing a picture answers 200 even when storage cannot delete the file', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, { body }) =>
    String(url).endsWith('/upload')
      ? Response.json({ secure_url: `https://res.cloudinary.com/demo/image/upload/kadam/${body.get('public_id')}.png` })
      : new Response('down', { status: 500 }),
  );
  const env = readEnv({ NODE_ENV: 'test', MONGODB_URI: 'mongodb://x', JWT_SECRET: 'k'.repeat(48), CLOUDINARY_CLOUD_NAME: 'demo', CLOUDINARY_API_KEY: '123456789', CLOUDINARY_API_SECRET: 's'.repeat(32) });
  const agent = request.agent(createApp({ env, dbReady: () => true, log: { error: () => {} } }));
  const { csrfToken } = (await agent.get('/api/auth/csrf')).body;
  const email = `picture-${Date.now()}@example.com`;
  await agent.post('/api/auth/signup').set('X-CSRF-Token', csrfToken).send({ name: 'Picture Admin', email, password: PASSWORD }).expect(201);
  await User.updateOne({ email }, { role: 'admin' });

  const added = await agent.post('/api/admin/products/kesar/pictures').set('X-CSRF-Token', csrfToken).attach('picture', PNG, 'a.png').expect(201);
  const name = added.body.product.images[0].split('/').pop().replace('.png', '');
  await agent.delete(`/api/admin/products/kesar/pictures/${name}`).set('X-CSRF-Token', csrfToken).expect(200);
  assert.equal((await Product.findOne({ slug: 'kesar' })).images.length, 0);
});
