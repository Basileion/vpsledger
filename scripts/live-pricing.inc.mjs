// Live-read pricing enrichment for DigitalOcean / Vultr / Linode pricing guides (ACT-20261214-V2-01..03).
// Source: data/live-pricing-2026-12-14.json (every figure read from the vendor's own page/API on that date).
import fs from 'node:fs';import path from 'node:path';
export default function liveEnrich(root,esc){
  const LV=JSON.parse(fs.readFileSync(path.join(root,'data/live-pricing-2026-12-14.json'),'utf8'));
  const d=n=>'$'+(Math.round(n*100)/100).toFixed(2);
  const dm=n=>Number.isInteger(n)?'$'+n:'$'+n.toFixed(2);
  const tbl=(rows,hdr,body)=>'<div class="tbl"><table><thead><tr>'+hdr.map((h,i)=>'<th'+(i>=2?' class="n"':'')+'>'+h+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>';
  const A=(u,t)=>'<a href="'+u+'" rel="noopener">'+esc(t)+'</a>';
  const out={};
  // ---------- DigitalOcean
  {const X=LV.digitalocean,R=X.rows,r4=R.find(r=>r.ram==='4 GiB'),r2=R.find(r=>r.ram==='2 GiB'&&r.vcpu===1);
   const answer='As of '+LV.read+', DigitalOcean Basic (shared-CPU) Droplets run from '+dm(R[0].price)+'/mo (512 MiB) to '+dm(R.at(-1).price)+'/mo (16 GiB). The common sizes are 1 vCPU / 2 GiB at '+dm(r2.price)+'/mo and 2 vCPU / 4 GiB at '+dm(r4.price)+'/mo. A public IPv4 is included. Weekly backups add 20% ('+d(r4.price*0.2)+'/mo on the 4 GiB plan), extra outbound transfer costs $0.01/GiB, and Droplets have billed per second since Jan 1, 2026.';
   const faq=[
    ['How much does a DigitalOcean Droplet cost per month?',answer],
    ['What is the cheapest DigitalOcean Droplet?','The cheapest Basic Droplet is 512 MiB / 1 vCPU / 10 GiB SSD at '+dm(R[0].price)+'/mo. The 1 GiB plan is '+dm(R[1].price)+'/mo and the 2 GiB plan is '+dm(R[2].price)+'/mo (DigitalOcean pricing page, read '+LV.read+').'],
    ['Does DigitalOcean charge for backups?','Yes. On Basic Droplets weekly backups add 20% of the Droplet price and daily backups add 30%, so a '+dm(r4.price)+' Droplet costs '+d(r4.price*1.2)+'/mo with weekly backups (DigitalOcean backups pricing docs, read '+LV.read+'). Snapshots are billed separately at $0.06/GB per month.'],
    ['How much is DigitalOcean bandwidth?','Each plan includes outbound transfer (for example 4,000 GiB on the 4 GiB plan). Allowances are pooled across all Droplets in a team, and extra outbound transfer is $0.01 per GiB. Inbound transfer is free (DigitalOcean bandwidth docs, read '+LV.read+').'],
    ['Is a public IPv4 address included?','Yes, for bundled-plan Droplets a public IPv4 is included at no extra cost (DigitalOcean pricing page, read '+LV.read+'). Droplets on the newer v5 configuration list public IPv4 as a separate invoice line, currently $0.00/hour but subject to change.'],
    ['How is a Droplet billed?','Per second, with a 60-second or $0.01 minimum, since Jan 1, 2026. Bundled-plan Droplets stop accruing at the monthly price (DigitalOcean docs cap billing at 28 days of seconds per cycle).']
   ];
   const body=R.map(r=>'<tr><td>'+r.ram+' / '+r.vcpu+' vCPU</td><td>'+r.disk+' SSD</td><td class="n">'+r.transfer+'</td><td class="n">'+dm(r.price)+'</td><td class="n">'+d(r.price*0.2)+'</td><td class="n">'+d(r.price*1.2)+'</td></tr>').join('');
   const html='<h2>All Basic Droplet plans, read live '+LV.read+'</h2><p class="mut">Basic (shared-CPU) Droplets. “With backups” adds the 20% weekly-backup fee. Excludes tax and overage. Source: '+A(X.source,'DigitalOcean Droplet pricing')+'.</p>'+tbl(R,['Plan','Disk','Included transfer','List $/mo','Weekly backup','With backups'],body)
    +'<h2>What else costs money</h2><ul><li><b>Backups:</b> 20% (weekly) or 30% (daily) of the Droplet price on Basic plans. '+A(X.docs.backups,'DigitalOcean backups pricing')+'.</li><li><b>Bandwidth:</b> pooled team allowance, then $0.01/GiB outbound. '+A(X.docs.bandwidth,'DigitalOcean bandwidth billing')+'.</li><li><b>Snapshots:</b> $0.06/GB per month.</li><li><b>Billing:</b> per second (60-second minimum) since Jan 1, 2026.</li></ul>'
    +'<h2>Questions</h2>'+faq.slice(1).map(([q,a])=>'<h3 class="h3">'+esc(q)+'</h3><p>'+esc(a)+'</p>').join('');
   out.digitalocean={title:'DigitalOcean Droplet pricing 2026: plans, backups, bandwidth | VPSLedger',h1:'DigitalOcean Droplet pricing (2026)',eyebrow:'Provider pricing · re-read live '+LV.read,desc:'DigitalOcean Droplets from '+dm(R[0].price)+'/mo: 1 GiB '+dm(R[1].price)+', 2 GiB '+dm(R[2].price)+', 4 GiB '+dm(r4.price)+'. Backups add 20%, extra transfer $0.01/GiB. Read live '+LV.read+'.',answer,faq,html};}
  // ---------- Vultr
  {const X=LV.vultr,R=X.rows,g=id=>R.find(r=>r.id===id);
   const answer='As of '+LV.read+', Vultr Cloud Compute (regular) lists 1 vCPU / 1 GB at '+dm(g('vc2-1c-1gb').price)+'/mo, 1 vCPU / 2 GB at '+dm(g('vc2-1c-2gb').price)+'/mo, 2 vCPU / 4 GB at '+dm(g('vc2-2c-4gb').price)+'/mo and 4 vCPU / 8 GB at '+dm(g('vc2-4c-8gb').price)+'/mo. An IPv6-only 512 MB plan is '+dm(g('vc2-1c-0.5gb-v6').price)+'/mo. Automatic backups add 20%, and bandwidth beyond the plan quota is $0.01/GB.';
   const faq=[
    ['How much does a Vultr VPS cost per month?',answer],
    ['What is the cheapest Vultr plan?','The lowest paid plan in the public API is the IPv6-only 512 MB / 1 vCPU plan at '+dm(g('vc2-1c-0.5gb-v6').price)+'/mo. The cheapest plan with IPv4 that is broadly available is 1 vCPU / 1 GB at '+dm(g('vc2-1c-1gb').price)+'/mo, listed in '+g('vc2-1c-1gb').locations+' locations. The 512 MB IPv4 plan at '+dm(g('vc2-1c-0.5gb').price)+'/mo is listed in only '+g('vc2-1c-0.5gb').locations+' location (Vultr public API, read '+LV.read+').'],
    ['Does Vultr charge for backups?','Yes. Enabling Automatic Backups adds 20% to the instance base hourly or monthly price, prorated by uptime, so a '+dm(g('vc2-2c-4gb').price)+' instance costs '+d(g('vc2-2c-4gb').price*1.2)+'/mo with backups (Vultr billing docs, updated 26 Oct 2026, read '+LV.read+').'],
    ['How much is Vultr bandwidth overage?','Bandwidth beyond your plan quota is billed at $0.01 per GB (Vultr billing docs, updated 26 Oct 2026, read '+LV.read+'). The 4 GB plan includes '+g('vc2-2c-4gb').transfer+' of transfer in the API.']
   ];
   const body=R.map(r=>'<tr><td>'+r.ram+' / '+r.vcpu+' vCPU'+(r.id.endsWith('-v6')?' (IPv6 only)':'')+'</td><td>'+r.disk+' SSD</td><td class="n">'+r.transfer+'</td><td class="n">'+dm(r.price)+'</td><td class="n">'+d(r.price*0.2)+'</td><td class="n">'+d(r.price*1.2)+'</td><td class="n">'+r.locations+'</td></tr>').join('');
   const html='<h2>Cloud Compute plans, read live '+LV.read+'</h2><p class="mut">Regular Cloud Compute (vc2) from Vultr’s public API. “With backups” adds the 20% Automatic Backups fee. “Locations” is how many Vultr locations list the plan in the API. Excludes tax and overage. Source: '+A(X.source,'Vultr plans API')+'.</p>'+tbl(R,['Plan','Disk','Included transfer','List $/mo','Backups','With backups','Locations'],body)
    +'<h2>What else costs money</h2><ul><li><b>Backups:</b> +20% of the instance price. '+A(X.docs.backups,'Vultr backup cost')+'.</li><li><b>Bandwidth:</b> $0.01/GB beyond plan quota. '+A(X.docs.overage,'Vultr overage rate')+'.</li></ul>'
    +'<h2>Questions</h2>'+faq.slice(1).map(([q,a])=>'<h3 class="h3">'+esc(q)+'</h3><p>'+esc(a)+'</p>').join('');
   out.vultr={title:'Vultr pricing 2026: Cloud Compute plans, backups, bandwidth | VPSLedger',h1:'Vultr pricing (2026)',eyebrow:'Provider pricing · re-read live '+LV.read,desc:'Vultr Cloud Compute from '+dm(g('vc2-1c-1gb').price)+'/mo (1 GB), '+dm(g('vc2-2c-4gb').price)+' (4 GB), '+dm(g('vc2-4c-8gb').price)+' (8 GB). Backups +20%, overage $0.01/GB. Read live '+LV.read+'.',answer,faq,html};}
  // ---------- Linode
  {const X=LV.linode,R=X.rows,g=id=>R.find(r=>r.id===id);
   const answer='As of '+LV.read+', Linode (Akamai Cloud) shared-CPU plans are Nanode 1 GB at '+dm(g('g6-nanode-1').price)+'/mo, 2 GB at '+dm(g('g6-standard-1').price)+', 4 GB at '+dm(g('g6-standard-2').price)+' and 8 GB at '+dm(g('g6-standard-4').price)+'. Backups are a flat per-plan add-on ('+dm(g('g6-nanode-1').backup)+' on Nanode, '+dm(g('g6-standard-2').backup)+' on 4 GB). Transfer beyond the pooled allowance is $0.005/GB, and Jakarta and São Paulo cost 20% and 40% more.';
   const faq=[
    ['How much does a Linode (Akamai) VPS cost per month?',answer],
    ['What is the cheapest Linode plan?','Nanode 1 GB: 1 vCPU, 25 GB disk, 1,000 GB transfer, '+dm(g('g6-nanode-1').price)+'/mo or $0.0075/hour (Linode API, read '+LV.read+'). In Jakarta it is '+dm(g('g6-nanode-1').jakarta)+'/mo and in São Paulo '+dm(g('g6-nanode-1').saoPaulo)+'/mo.'],
    ['How much do Linode backups cost?','A flat monthly fee per plan, not a percentage: '+R.map(r=>r.ram+' '+dm(r.backup)).join(', ')+' (Linode API, read '+LV.read+').'],
    ['How much is Linode transfer overage?','Outbound transfer beyond your pooled monthly allowance is $0.005/GB in most regions, $0.015/GB in Jakarta and $0.007/GB in São Paulo (Linode network-transfer price API, read '+LV.read+'). Inbound and same-data-center private traffic is free, per Akamai’s transfer docs.'],
    ['Is Linode billed hourly?','Yes. You are charged the hourly rate, rounded up to the nearest hour (Akamai Cloud pricing page FAQ, read '+LV.read+'). A 1 GB VM deleted after 24 hours costs $0.18 (24 hours x $0.0075).']
   ];
   const body=R.map(r=>'<tr><td>'+esc(r.name)+'</td><td class="n">'+r.vcpu+'</td><td class="n">'+r.disk+'</td><td class="n">'+r.transfer+'</td><td class="n">'+dm(r.price)+'</td><td class="n">'+dm(r.backup)+'</td><td class="n">'+d(r.price+r.backup)+'</td><td class="n">'+dm(r.jakarta)+' / '+dm(r.saoPaulo)+'</td></tr>').join('');
   const html='<h2>Shared-CPU plans, read live '+LV.read+'</h2><p class="mut">Nanode and shared Linode plans from the official Linode API. “With backups” adds the flat per-plan backup price. The last column is the Jakarta / São Paulo list price. Excludes tax and overage. Source: '+A(X.source,'Linode types API')+'.</p>'+tbl(R,['Plan','vCPU','Disk','Included transfer','List $/mo','Backups','With backups','Jakarta / São Paulo'],body)
    +'<h2>What else costs money</h2><ul><li><b>Backups:</b> flat per plan, $2 to $40/mo across these plans.</li><li><b>Transfer:</b> pooled allowance, then $0.005/GB (Jakarta $0.015, São Paulo $0.007). '+A(X.docs.transfer,'Linode transfer prices API')+' · '+A(X.docs.netdoc,'Akamai transfer docs')+'.</li><li><b>Regional pricing:</b> Jakarta +20%, São Paulo +40% on every plan above.</li></ul>'
    +'<h2>Questions</h2>'+faq.slice(1).map(([q,a])=>'<h3 class="h3">'+esc(q)+'</h3><p>'+esc(a)+'</p>').join('');
   out.linode={title:'Linode (Akamai) pricing 2026: plans, backups, transfer | VPSLedger',h1:'Linode (Akamai Cloud) pricing (2026)',eyebrow:'Provider pricing · re-read live '+LV.read,desc:'Linode from '+dm(g('g6-nanode-1').price)+'/mo (1 GB), '+dm(g('g6-standard-1').price)+' (2 GB), '+dm(g('g6-standard-2').price)+' (4 GB). Flat backup fees, $0.005/GB overage. Read live '+LV.read+'.',answer,faq,html};}
  return out;
}
