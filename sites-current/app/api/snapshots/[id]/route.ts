import {publicHistoricalEdition} from '../../../../lib/public-release';
import {withPublicMetadataVersion} from '../../../../lib/public-metadata';
import {sharedSnapshot} from '../../../../lib/shared-source';
import {getStore} from '../../../../lib/server';
import {readResponse,errorResponse} from '../../../../lib/http';
export const dynamic='force-dynamic';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){const {id}=await params;if(!/^bc-[a-f0-9]{24}$/.test(id))return errorResponse('INVALID_SNAPSHOT_ID',400);try{const edition=await getStore().edition(id)??await sharedSnapshot(getStore(),id);if(!edition)return errorResponse('SNAPSHOT_NOT_FOUND',404);const projected=publicHistoricalEdition(edition);if(!projected)return errorResponse('INVALID_HISTORICAL_CUTOFF',422);return withPublicMetadataVersion(await readResponse(request,{historical:true,currentReading:false,calculatedAsOf:edition.checkedAt,edition:projected},3600));}catch{return errorResponse('SNAPSHOT_UNAVAILABLE');}}
