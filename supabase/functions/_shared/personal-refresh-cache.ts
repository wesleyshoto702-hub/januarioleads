/** Merge a fresh Geoapify sample into an existing open-data cache.
 * Preserve previously discovered businesses and verified/manual details.
 * Google-derived records must never enter persistent search cache.
 * The timestamp describes the latest sample, not verification of every retained record.
 */
export function mergePersonalRefreshSample(previous: unknown, incoming: readonly unknown[]) {
  type OpenRow = Record<string, unknown> & {placeId:string; name:string; source:"geoapify"|"overture"};
  const valid=(v:unknown):v is OpenRow=>{
    if(!v || typeof v!=="object") return false;
    const r=v as Record<string,unknown>;
    return (r.source==="geoapify"||r.source==="overture") &&
      typeof r.placeId==="string" && r.placeId.startsWith(r.source+":") &&
      typeof r.name==="string" && Boolean(r.name.trim());
  };
  const existing=new Map<string,OpenRow>();
  for(const r of Array.isArray(previous)?previous:[]) if(valid(r))existing.set(r.placeId,r);
  const fresh=incoming.filter(valid).filter(r=>r.source==="geoapify");
  const hadGeo=[...existing.values()].some(r=>r.source==="geoapify");
  let newInSample=0;
  for(const r of fresh){
    const old=existing.get(r.placeId);
    if(!old){newInSample++; if(existing.size<60)existing.set(r.placeId,r);continue;}
    // Keep curated Instagram metadata; update only provider contact/location fields.
    if(old.instagramConfidence==="high" && !old.instagramNeedsReview){
      const {instagram,instagramConfidence,instagramSource,instagramUsername,instagramDisplayName,instagramCheckedAt,instagramSearchSignature,instagramNeedsReview}=old;
      existing.set(r.placeId,{...old,...r,instagram,instagramConfidence,instagramSource,instagramUsername,instagramDisplayName,instagramCheckedAt,instagramSearchSignature,instagramNeedsReview});
    }else existing.set(r.placeId,{...old,...r});
  }
  return {results:[...existing.values()].slice(0,60),newInSample:hadGeo?newInSample:null,hadPrevious:Array.isArray(previous)&&previous.some(valid)};
}
