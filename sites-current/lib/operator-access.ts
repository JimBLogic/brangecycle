// Sites dispatch is the trusted source of authenticated visitor identity.
export function isMacroOwner(headers:Headers,configuredEmail?:string){
 const caller=headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
 return !!headers.get('oai-authenticated-user-id')?.trim()&&!!caller&&!!configuredEmail?.trim()&&caller===configuredEmail.trim().toLowerCase();
}
