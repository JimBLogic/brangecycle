import {OrangePulse} from '../components/orange-pulse';
import type {Metadata,Viewport} from 'next';
import {headers} from 'next/headers';
import './globals.css';
import {THEME_BOOTSTRAP} from '../lib/theme';
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover'};
export const metadata:Metadata={title:{default:'BrangeCycle',template:'%s · BrangeCycle'},description:'Public beta of educational research on Bitcoin and macroeconomic cycles through an Austrian lens.',robots:{index:false,follow:false},icons:{icon:'/favicon-v4.svg',apple:'/apple-touch-icon-v4.png'},metadataBase:new URL('https://brangecycle.jimblogic.chatgpt.site')};
export default async function RootLayout({children}:{children:React.ReactNode}){const h=await headers();const locale=h.get('x-brangecycle-locale')==='es'?'es':'en';return <html lang={locale} data-theme="dark" data-theme-preference="default" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:THEME_BOOTSTRAP}}/></head><body>{children}<OrangePulse/></body></html>}
