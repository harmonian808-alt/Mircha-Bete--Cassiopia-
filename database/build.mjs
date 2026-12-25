import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const root=path.dirname(fileURLToPath(import.meta.url));
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,24);
const norm=s=>String(s||'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
const num=x=>x==null || x==='' || !Number.isFinite(Number(x)) ? null : Number(x);
export function matches(a,b) {
  if (!a.eligible || !b.eligible || !norm(a.area) || norm(a.area)!==norm(b.area) ||
      !a.property_type || norm(a.property_type)!==norm(b.property_type) ||
      a.bedrooms==null || a.bedrooms!==b.bedrooms || !a.currency || a.currency!==b.currency ||
      a.price_period!=='monthly' || b.price_period!=='monthly' ||
      !a.price_amount || !b.price_amount || !a.size_m2 || !b.size_m2) return false;
  if (a.floor!=null && b.floor!=null && a.floor!==b.floor) return false;
  return Math.abs(a.price_amount-b.price_amount)/Math.min(a.price_amount,b.price_amount)<=0.06 &&
    Math.abs(a.size_m2-b.size_m2)<=Math.max(3,Math.min(a.size_m2,b.size_m2)*0.06);
}
export function groupAdverts(input) {
  const unique=new Map();
  for (const r of input) {
    let u; try { u=new URL(r.source_url); } catch { continue; }
    if (!['http:','https:'].includes(u.protocol)) continue;
    const key=u.href;
    if (!unique.has(key)) unique.set(key,{...r,source_url:key,input_count:1});
    else {
      const prior=unique.get(key), newer=(r.captured_at||'')>(prior.captured_at||'');
      const primary=newer?r:prior, secondary=newer?prior:r;
      const merged={...primary,source_url:key,input_count:prior.input_count+1};
      for (const [k,v] of Object.entries(secondary)) if (merged[k]==null && v!=null) merged[k]=v;
      unique.set(key,merged);
    }
  }
  const rows=[...unique.values()].sort((a,b)=>a.source_url.localeCompare(b.source_url));
  const groups=[];
  for (const r of rows) {
    // Require a match with every member to avoid transitive chains.
    const group=groups.find(g=>g.every(x=>matches(x,r)));
    if (group) group.push(r); else groups.push([r]);
  }
  return groups;
}
const quote=v=>v==null?'NULL':typeof v==='number'?(Number.isFinite(v)?String(v):'NULL'):
  typeof v==='boolean'?String(v):"'"+String(v).replaceAll("'","''")+"'";
const insert=(table,cols,values)=>'INSERT INTO '+table+' ('+cols.join(',')+') VALUES ('+
  values.map(quote).join(',')+') ON CONFLICT DO NOTHING;\n';
if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const input=JSON.parse(fs.readFileSync(path.join(root,'data/adverts.json'),'utf8'));
  const groups=groupAdverts(input);
  let sql='-- Mircha Bete property groups and original adverts\nBEGIN;\n';
  for (const g of groups) {
    const id=hash(g[0].source_url);
    sql+=insert('properties',['id','match_reason'],[id,g.length>1?'Similar area, type, bedrooms, size and price':'Single advert']);
    for (const r of g) {
      const cols=['source_url','source','area','sub_city','property_type','bedrooms','size_m2','floor',
        'price_amount','currency','price_period','captured_at','posted_at','photo_url','eligible','input_count'];
      sql+=insert('adverts',['id','property_id',...cols],[hash(r.source_url),id,...cols.map(c=>r[c]??null)]);
    }
  }
  fs.writeFileSync(path.join(root,'seed.sql'),sql);
  const eligible=groups.filter(g=>g.some(r=>r.eligible));
  const report={input_records:input.length,unique_advert_links:groups.flat().length,property_groups:groups.length,
    eligible_property_groups:eligible.length,merged_groups:groups.filter(g=>g.length>1).length,
    example:groups.filter(g=>g.length>1).sort((a,b)=>b.length-a.length)[0]?.map(r=>({source_url:r.source_url,area:r.area,bedrooms:r.bedrooms,size_m2:r.size_m2,price_amount:r.price_amount,currency:r.currency}))||[]};
  fs.writeFileSync(path.join(root,'data/grouping-report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({...report,example:report.example.length},null,2));
}
