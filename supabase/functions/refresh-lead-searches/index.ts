import { selectInternalSupabaseCredential } from "../_shared/internal-supabase-credential.ts";
import { approvedExternalPlacesDailyCap } from "../_shared/external-provider-approval.ts";
import { searchGeoapifyFirst } from "../_shared/geoapify-search.ts";
import { geoapifyCategoryForSegment } from "../_shared/geoapify-niche-categories.ts";
import { mergePersonalRefreshSample } from "../_shared/personal-refresh-cache.ts";

const url = Deno.env.get("SUPABASE_URL")?.replace(/\/$/,"");
const credential = selectInternalSupabaseCredential(Deno.env.get("SUPABASE_SECRET_KEYS"),Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
type Row={user_id:string;location_key:string;segment:string;city:string;state:string;checked_at:string;auto_refresh_attempt_at:string;results:unknown;page_count:number};
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"no-store"}});
async function rest(path:string,init:RequestInit={}){
  if(!url||!credential)throw Error("backend_not_configured");
  return fetch(url+"/rest/v1/"+path,{...init,signal:AbortSignal.timeout(5000),headers:{
    apikey:credential.key,...(credential.authorization?{Authorization:credential.authorization}:{}),
    "Content-Type":"application/json",...init.headers,
  }});
}
async function authorized(request:Request){
  const provided=request.headers.get("x-sync-secret")?.trim();
  if(!provided||provided.length>512)return false;
  const response=await rest("sync_internal_config?select=secret_hash&config_key=eq.sync_leads_cron_secret_sha256&limit=1");
  if(!response.ok)return false;
  const rows=await response.json() as {secret_hash?:string}[];
  const expected=rows[0]?.secret_hash;
  if(!expected||!/^[a-f0-9]{64}$/.test(expected))return false;
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(provided))),b=>b.toString(16).padStart(2,"0")).join("");
  let diff=0;for(let i=0;i<64;i++)diff|=digest.charCodeAt(i)^expected.charCodeAt(i);
  return diff===0;
}
async function patch(row:Row,values:Record<string,unknown>){
  // Do not overwrite a newer manual search.
  const q=new URLSearchParams({user_id:"eq."+row.user_id,location_key:"eq."+row.location_key,segment:"eq."+row.segment,
    checked_at:"eq."+row.checked_at,auto_refresh_attempt_at:"eq."+row.auto_refresh_attempt_at});
  const response=await rest("places_search_cache?"+q,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify(values)});
  if(!response.ok)throw Error("cache_update_failed");
  return (await response.json() as unknown[]).length===1;
}
Deno.serve(async request=>{
  if(request.method!=="POST")return reply({ok:false},405);
  try{
    if(!await authorized(request))return reply({ok:false},401);
    const body=await request.json().catch(()=>({}));
    if(body?.dryRun===true)return reply({ok:true,mode:"dry-run",externalRequests:0});
    if(url!=="https://czkazbianiflhldenhcj.supabase.co")return reply({ok:false,reason:"production_only"},403);
    const key=Deno.env.get("GEOAPIFY_API_KEY")?.trim();
    const cap=approvedExternalPlacesDailyCap("geoapify",Deno.env.get("GEOAPIFY_SEARCH_DAILY_CAP")??"50",undefined);
    if(!key||!cap)return reply({ok:false,reason:"geoapify_disabled"},503);
    // One actual search per invocation; skip unsupported niches without spending.
    for(let i=0;i<10;i++){
      const claim=await rest("rpc/claim_due_places_refresh",{method:"POST",body:"{}"});
      if(!claim.ok)throw Error("claim_failed");
      const row=(await claim.json() as Row[])[0];
      if(!row)return reply({ok:true,processed:0});
      if(!geoapifyCategoryForSegment(row.segment)){
        await patch(row,{auto_refresh_status:"unsupported"});
        continue;
      }
      const geo=await searchGeoapifyFirst({apiKey:key,city:row.city,state:row.state,segment:row.segment,
        reserveCredit:async operation=>{
          const reservation=await rest("rpc/claim_saas_geoapify_api_budget",{method:"POST",body:JSON.stringify({p_user_id:row.user_id,p_operation:operation})});
          return reservation.ok && await reservation.json()===true;
        }});
      if(!geo.ok){
        await patch(row,{auto_refresh_status:"failed"});
        return reply({ok:false,reason:geo.reason},503);
      }
      const merged=mergePersonalRefreshSample(row.results,geo.results);
      const now=new Date().toISOString();
      const updated=await patch(row,{results:merged.results,
        next_page_token:merged.hadPrevious?null:geo.nextPageToken,
        page_count:merged.hadPrevious?Math.max(1,row.page_count||1):1,
        checked_at:now,updated_at:now,auto_refresh_at:now,auto_refresh_status:"ok",
        auto_refresh_new_count:merged.newInSample});
      return reply({ok:true,processed:1,updated,results:merged.results.length,newInSample:merged.newInSample});
    }
    return reply({ok:true,processed:0,unsupportedSkipped:10});
  }catch{return reply({ok:false,reason:"refresh_failed"},500)}
});
