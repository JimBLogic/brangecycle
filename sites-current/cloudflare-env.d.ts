declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    PRIVATE_JOBS_ENABLED?: string;
  }
}
