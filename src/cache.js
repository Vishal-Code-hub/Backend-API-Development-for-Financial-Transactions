import Redis from 'ioredis';

let redis;
if (process.env.REDIS_URL) {
  redis = new Redis(process.env.REDIS_URL, { lazyConnect: true });
  redis.on('error', (e) => console.error('Redis error', e?.message));
  redis.connect().catch(() => {});
}

export const cache = {
  async get(key) {
    if (!redis) return null;
    try { return await redis.get(key); } catch { return null; }
  },
  async setex(key, ttlSeconds, value) {
    if (!redis) return;
    try { await redis.set(key, value, 'EX', ttlSeconds); } catch {}
  },
  async del(key) {
    if (!redis) return;
    try { await redis.del(key); } catch {}
  }
};
