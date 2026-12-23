declare namespace Cloudflare {
  interface Env {
    FRED_API_KEY?: string;
    BLS_API_KEY?: string;
    EIA_API_KEY?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
    MACRO_REFRESH_OWNER_ID?: string;
    MACRO_MCP_OWNER_EMAIL?: string;
    MACRO_COMMISSION_AT_UTC?: string;
    PRIVATE_JOBS_ENABLED?: string;
  }
}
