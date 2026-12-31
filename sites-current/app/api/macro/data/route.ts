import {env} from "cloudflare:workers";
import {POST as collect} from "../../../../lib/macro-core/app/api/data/route";
import {publicNativeMacro} from "../../../../lib/public-release";
import {readSharedRequest} from "../../../../lib/shared-source";
import {getStore} from "../../../../lib/server";
import {errorResponse,readCurrentResponse} from "../../../../lib/http";
export const dynamic = "force-dynamic";
export async function GET(request:Request){
  try{
    const {nativeData,now}=await readSharedRequest(getStore(),{archive:false,quote:false,fallback:false});
    return nativeData?readCurrentResponse(request,publicNativeMacro(nativeData,now)):errorResponse("NO_LOCAL_MACRO_EDITION");
  }catch{return errorResponse("NO_LOCAL_MACRO_EDITION");}
}
export async function POST(request:Request){
  // Public deployment: writes stay disabled unless an authenticated owner is explicitly configured.
  if(env.PRIVATE_JOBS_ENABLED!=="true") return Response.json({errorCode:"PRIVATE_JOBS_DISABLED"},{status:403});
  if(!env.MACRO_REFRESH_OWNER_ID || request.headers.get("oai-authenticated-user-id")!==env.MACRO_REFRESH_OWNER_ID)
    return Response.json({errorCode:"OWNER_REQUIRED"},{status:403});
  const origin=request.headers.get("origin");
  if(origin&&origin!==new URL(request.url).origin) return Response.json({errorCode:"CROSS_ORIGIN_WRITE_REJECTED"},{status:403});
  if(new URL(request.url).search||(request.headers.get("content-length") && request.headers.get("content-length")!=="0"))
    return Response.json({errorCode:"INVALID_MACRO_JOB"},{status:400});
  return collect(request);
}
