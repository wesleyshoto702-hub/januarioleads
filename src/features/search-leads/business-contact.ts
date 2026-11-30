/**
 * A directory-provided email is a contact candidate, not proof that the
 * address belongs to the business. Never mark it as verified automatically.
 * This helper is intentionally pure: searching/filtering doesn't call APIs.
 */
export function hasUsableBusinessEmail(raw: string | null | undefined): boolean {
  if (typeof raw !== "string") return false;
  const value = raw.trim();
  return value.length > 0 && value.length <= 254 &&
    /^[a-z0-9._%+-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(value);
}

/** Directory/social links do not prove the company has a standalone website.
 * A valid-looking domain still does not establish ownership or availability.
 */
export function hasUsableBusinessWebsite(raw: string | null | undefined): boolean {
  if(typeof raw!=="string" || !raw.trim() || raw.length>1000)return false;
  const input=raw.trim();
  if(/^[a-z][a-z0-9+.-]*:/i.test(input)&&!/^https?:\/\//i.test(input))return false;
  try{
    const url=new URL(/^https?:\/\//i.test(input)?input:"https://"+input);
    const host=url.hostname.toLowerCase();
    if(!host.includes(".") || url.username || url.password || /^\d+\.\d+\.\d+\.\d+$/.test(host))return false;
    const platforms=["instagram.com","facebook.com","fb.com","fb.me","tiktok.com","linkedin.com",
      "youtube.com","youtu.be","wa.me","whatsapp.com","linktr.ee","beacons.ai","bio.site","g.page","goo.gl"];
    if(platforms.some(p=>host===p||host.endsWith("."+p)))return false;
    if((host==="google.com"||host==="google.com.br"||host==="www.google.com"||host==="www.google.com.br") &&
      /^\/(maps|search)(\/|$)/i.test(url.pathname))return false;
    return true;
  }catch{return false;}
}
