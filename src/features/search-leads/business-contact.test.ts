import { hasUsableBusinessEmail, hasUsableBusinessWebsite } from "./business-contact.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw Error(message);
}
Deno.test("Overture contacts: show valid unverified emails without external calls", () => {
  assert(hasUsableBusinessEmail("contato@empresa.com.br"), "Regular email");
  assert(hasUsableBusinessEmail("  suporte@loja.com  "), "Trimmed email");
  for (const invalid of [null, undefined, "", "não informado", "nome@", "@site.com",
    "contato@localhost", "alguem@site.com\r\nBcc:xx@site.com", "contato @site.com",
    "mailto:alguem@site.com"]) {
    assert(!hasUsableBusinessEmail(invalid), "Invalid/untrusted directory email should be filtered");
  }
});

Deno.test("Social links do not count as an identified standalone website",()=>{
 for(const value of ["https://instagram.com/empresa","linktr.ee/empresa","https://wa.me/5535999999999","https://www.google.com/maps/place/A","javascript:alert(1)","sem site"])assert(!hasUsableBusinessWebsite(value),"Reject "+value);
 for(const value of ["empresa.com.br","https://sites.google.com/view/empresa","https://empresa.wixsite.com/home","https://instagram.com.empresa.com.br"])assert(hasUsableBusinessWebsite(value),"Accept "+value);
});
