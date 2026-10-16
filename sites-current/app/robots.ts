import type {MetadataRoute} from 'next';
import {headers} from 'next/headers';
import {resolveSeoPolicy,robotsPolicy} from '../lib/seo-policy';
export const dynamic='force-dynamic';
export default async function robots():Promise<MetadataRoute.Robots>{const h=await headers();return robotsPolicy(resolveSeoPolicy(h.get('x-brangecycle-origin')??'',process.env.NODE_ENV==='production'));}
