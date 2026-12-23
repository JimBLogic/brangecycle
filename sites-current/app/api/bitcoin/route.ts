import {errorResponse} from '../../../lib/http';
export const dynamic='force-dynamic';
export async function GET(){return errorResponse('SPOT_NOT_IN_PUBLIC_BETA',503);}
