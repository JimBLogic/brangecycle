import {env} from 'cloudflare:workers';
import {Store} from '../db/store';
export function getStore(){if(!env.DB)throw new Error('DATABASE_UNAVAILABLE');return new Store(env.DB);}
