import type {Metadata} from 'next';
import {headers} from 'next/headers';
import './globals.css';
export const metadata:Metadata={title:{default:'BrangeCycle',template:'%s · BrangeCycle'},description:'Bitcoin & macro cycles through an Austrian lens.',robots:{index:false,follow:false},icons:{icon:'/favicon-v2.svg',apple:'/apple-touch-icon-v2.png'},metadataBase:new URL('https://brangecycle.jimblogic.chatgpt.site')};
export default async function RootLayout({children}:{children:React.ReactNode}){const h=await headers();const locale=h.get('x-brangecycle-locale')==='es'?'es':'en';return <html lang={locale} suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:"try{document.documentElement.dataset.theme=localStorage.getItem('brangecycle:theme')==='light'?'light':'dark'}catch(e){}"}}/></head><body>{children}</body></html>}
