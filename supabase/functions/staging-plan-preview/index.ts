// Retired: personal-only workspace has no subscriptions or plan simulation.
// Keep an inert tombstone so an old deployment can be safely replaced.
Deno.serve(() => Response.json({ok:false,code:"RETIRED",message:"Recurso descontinuado."},{status:410,headers:{"Cache-Control":"no-store"}}));
