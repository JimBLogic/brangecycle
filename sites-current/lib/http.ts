import {sha256} from './economics/integrity';
export const SECURITY_HEADERS={'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()','X-Robots-Tag':'noindex, nofollow'};
function matchesEtag(header:string|null,etag:string){
 if(!header)return false;if(header.trim()==='*')return true;
 // GET validators use weak comparison. Compression at the private edge can
 // turn a strong tag into W/"tag" without changing the decoded representation.
 return [...header.matchAll(/(?:^|,)\s*(?:W\/)?("[^"]*")\s*(?=,|$)/g)].some(m=>m[1]===etag);
}
export async function readResponse(request:Request,value:unknown,seconds=30){const text=JSON.stringify(value),etag='"'+await sha256(text)+'"';const headers={...SECURITY_HEADERS,'Content-Type':'application/json; charset=utf-8','Cache-Control':seconds?`private, max-age=${seconds}, must-revalidate`:'no-store','ETag':etag};if(matchesEtag(request.headers.get('if-none-match'),etag))return new Response(null,{status:304,headers});return new Response(text,{headers});}
export function errorResponse(code:string,status=503){return Response.json({status:'UNAVAILABLE',error:code},{status,headers:{...SECURITY_HEADERS,'Cache-Control':'no-store'}});}
