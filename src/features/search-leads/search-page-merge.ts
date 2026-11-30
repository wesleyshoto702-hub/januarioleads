/** Pure page merge used by Buscar Leads. Preserve a confirmed or manually
 * reviewed Instagram profile when a later page includes the same place ID
 * with only an unverified directory candidate. This is NOT a provider call. */
import type { BusinessSearchResult } from "./types.ts";
import { normalizeLocationText, sameLocation } from "../../lib/location.ts";

function confirmedInstagram(b:BusinessSearchResult) {
  return Boolean(b.instagram?.trim() &&
    b.instagramConfidence==="high" &&
    !b.instagramNeedsReview);
}
export function mergeSearchPageResults(
  previous:readonly BusinessSearchResult[],
  incoming:readonly BusinessSearchResult[],
):BusinessSearchResult[] {
  const uniqueByPlace = new Map<string,BusinessSearchResult>();
  for(const item of [...previous,...incoming]){
    const old=uniqueByPlace.get(item.placeId);
    if(old && confirmedInstagram(old) && !confirmedInstagram(item)){
      uniqueByPlace.set(item.placeId,{
        ...item,
        instagram:old.instagram,
        instagramConfidence:old.instagramConfidence,
        instagramSource:old.instagramSource,
        instagramUsername:old.instagramUsername,
        instagramDisplayName:old.instagramDisplayName,
        instagramCheckedAt:old.instagramCheckedAt,
        instagramSearchSignature:old.instagramSearchSignature,
        instagramNeedsReview:false,
      });
    }else{
      uniqueByPlace.set(item.placeId,item);
    }
  }
  // Pages can use different providers. Match only a full, known address +
  // business name + municipality, never a shared phone or name alone.
  const unique:BusinessSearchResult[]=[];
  for(const item of uniqueByPlace.values()){
    const name=normalizeLocationText(item.name),address=normalizeLocationText(item.address);
    const duplicate=name&&address&&item.city&&item.state&&unique.some(old=>
      old.source!==item.source && old.city && old.state && sameLocation(old,item) &&
      normalizeLocationText(old.name)===name && normalizeLocationText(old.address)===address);
    if(!duplicate)unique.push(item);
  }
  return unique;
}
