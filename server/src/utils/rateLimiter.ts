export class InMemoryRateLimiter {
  private readonly buckets = new Map<string, { count: number; resetAt: number }>();
  private checks = 0;

  constructor(private readonly limit: number, private readonly windowMs: number, private readonly maxKeys = 20_000) {}

  allow(key: string, now = Date.now()): boolean {
    this.checks += 1;
    if (this.checks % 256 === 0) {
      for (const [bucketKey, bucket] of this.buckets) if (now >= bucket.resetAt) this.buckets.delete(bucketKey);
    }
    const current = this.buckets.get(key);
    if (!current || now >= current.resetAt) {
      if (!current && this.buckets.size >= this.maxKeys) return false;
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }
    if (current.count >= this.limit) return false;
    current.count += 1;
    return true;
  }
}
