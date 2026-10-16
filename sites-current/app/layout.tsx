import type {Metadata} from 'next';
import {headers} from 'next/headers';
import './globals.css';
import {THEME_BOOTSTRAP} from '../lib/theme';
export const metadata:Metadata={title:{default:'BrangeCycle',template:'%s · BrangeCycle'},description:'Bitcoin & macro cycles through an Austrian lens.',robots:{index:false,follow:false},icons:{icon:[{url:'/prelaunch/favicon.svg',type:'image/svg+xml'},{url:'/prelaunch/favicon.ico',sizes:'any'}],apple:'/prelaunch/apple-touch-icon.png'},metadataBase:new URL('https://brangecycle.jimblogic.chatgpt.site')};
export default async function RootLayout({children}:{children:React.ReactNode}){const h=await headers();const locale=h.get('x-brangecycle-locale')==='es'?'es':'en';return <html lang={locale} data-theme="dark" data-theme-preference="default" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:THEME_BOOTSTRAP+";document.documentElement.dataset.js='enabled'"}}/></head><body>{children}</body></html>}
