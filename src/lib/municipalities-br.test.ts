import {MUNICIPALITIES_BR} from "./municipalities-br.snapshot.ts";
import {canonicalMunicipalityName,sameLocation} from "./location.ts";
import {normalizeBrazilianPhone,hasPlausibleBrazilianPhone} from "./brazilian-phone.ts";
function assert(value:unknown){if(!value)throw Error("Brazilian location regression");}
Deno.test("offline municipal reference has unique IBGE IDs for all 27 UFs",()=>{
 const entries=Object.values(MUNICIPALITIES_BR).flat();
 assert(Object.keys(MUNICIPALITIES_BR).length===27);
 assert(entries.length===5571);
 assert(new Set(entries.map(x=>x[0])).size===5571);
 assert(MUNICIPALITIES_BR["PI"]?.some(x=>x[0]==="2207108"));
 assert(MUNICIPALITIES_BR["MT"]?.some(x=>x[0]==="5101837"));
});
Deno.test("known aliases match the same location without merging different UFs",()=>{
 assert(canonicalMunicipalityName("Barão de Monte Alto","MG")==="barao do monte alto");
 assert(canonicalMunicipalityName("São Thomé das Letras","MG")==="sao tome das letras");
 assert(canonicalMunicipalityName("Fortaleza do Tabocão","TO")==="tabocao");
 assert(sameLocation({city:"Gracho Cardoso",state:"SE"},{city:"Graccho Cardoso",state:"SE"}));
 assert(!sameLocation({city:"Gracho Cardoso",state:"SE"},{city:"Graccho Cardoso",state:"SP"}));
});
Deno.test("DDD 55 without DDI is normalized, while DDI 55 is not duplicated",()=>{
 assert(normalizeBrazilianPhone("(55) 99999-1234")==="5555999991234");
 assert(normalizeBrazilianPhone("+55 (55) 99999-1234")==="5555999991234");
});

Deno.test("reject placeholders and explicit non-BR phones",()=>{
 assert(!hasPlausibleBrazilianPhone("indisponível"));
 assert(!hasPlausibleBrazilianPhone("+1 1234567890"));
 assert(hasPlausibleBrazilianPhone("+55 35 99999-1234"));
});
