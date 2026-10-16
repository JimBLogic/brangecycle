import {resolveSeoPolicy,sitemapXml} from '../../lib/seo-policy';
export const dynamic='force-dynamic';
export function GET(request:Request){const policy=resolveSeoPolicy(new URL(request.url).origin,process.env.NODE_ENV==='production');return new Response(sitemapXml(policy),{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});}
