import {mergePersonalRefreshSample} from "./personal-refresh-cache.ts";
const item=(id:string,source="geoapify")=>({placeId:source+":"+id,source,name:"Empresa "+id});
function assert(condition:unknown){if(!condition)throw Error("refresh merge regression");}
Deno.test("refresh keeps Overture, earlier pages and verified Instagram; refuses Google",()=>{
 const old={...item("1"),instagram:"https://instagram.com/test",instagramConfidence:"high"};
 const result=mergePersonalRefreshSample([old,item("2"),item("3","overture"),item("4","google_places")],[{...item("1"),instagram:null},item("5")]);
 assert(result.results.length===4);assert(result.results[0].instagram===old.instagram);
 assert(result.results.some(r=>r.placeId==="geoapify:2"));assert(result.results.some(r=>r.placeId==="overture:3"));
 assert(!result.results.some(r=>r.placeId==="google_places:4"));assert(result.newInSample===1);
});
Deno.test("empty provider page cannot erase results; cap remains 60",()=>{
 const old=Array.from({length:60},(_,i)=>item(String(i)));
 assert(mergePersonalRefreshSample(old,[]).results.length===60);
 assert(mergePersonalRefreshSample(old,[item("new")]).results.length===60);
 assert(mergePersonalRefreshSample([], [item("new")]).newInSample===null);
});
