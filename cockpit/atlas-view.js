/* A route holds the whole path. Back, Forward and copied links restore the same scale. */
(() => {
  'use strict';
  const pageSize = 8;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const buttonLink = (url, text) => '<a href="'+esc(url)+'">'+esc(text)+'</a>';

  function project(groups, records) {
    const items = groups.map(g => ({id:g.id,title:g.title,count:g.ids.length,kind:'region',area:g.title,links:[],linkCounts:{},tags:[]}));
    const owner = new Map();
    for (const group of groups) for (const id of group.ids) if (!owner.has(id)) owner.set(id, group.id);
    const byId = new Map(items.map(item=>[item.id,item]));
    const weights = new Map();
    for (const record of records) {
      const source = owner.get(record.id);
      if (!source) continue;
      for (const id of record.links) {
        const target = owner.get(id);
        if (!target || target === source) continue;
        const key = [source,target].sort().join('/');
        weights.set(key,(weights.get(key)||0)+1);
      }
    }
    // Show a connected backbone, then add the strongest remaining bridges.
    const parent=new Map(items.map(item=>[item.id,item.id]));
    function root(id) {
      while(parent.get(id)!==id) id=parent.get(id);
      return id;
    }
    const pairs=[...weights.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
    const chosen=new Set();
    for(const [key] of pairs) {
      const [a,b]=key.split('/'), l=root(a),r=root(b);
      if(l!==r){chosen.add(key);parent.set(l,r);}
    }
    for(const [key] of pairs){if(chosen.size>=Math.min(items.length+1,10))break;chosen.add(key);}
    for(const key of chosen) {
      const [a,b]=key.split('/');
      byId.get(a).links.push(b);
      byId.get(a).linkCounts[b]=weights.get(key);
      byId.get(b).linkCounts[a]=weights.get(key);
    }
    return items;
  }

  function mount(root, room, segments, records) {
    const atlas=window.CreatureAtlas.build(records);
    const index=new Map(records.map(r=>[r.id,r]));
    const url=(...path)=>'#'+[room,...path.filter(v=>v!=null&&v!=='')].map(encodeURIComponent).join('/');
    let [facetId,groupId,pageNumber]=segments;
    let focusId='';
    if(facetId==='r' && index.has(groupId)) {
      focusId=groupId;
      const facet=atlas.facets.find(f=>f.ids.includes(focusId));
      const group=facet?.groups.find(g=>g.ids.includes(focusId));
      if(facet&&group){facetId=facet.id;groupId=group.id;pageNumber=1+Math.floor(group.ids.indexOf(focusId)/pageSize);}
    }
    if(room==='graph-of-me' && !facetId) facetId='identity';
    const facet=atlas.facets.find(f=>f.id===facetId);
    const group=facet?.groups.find(g=>g.id===groupId);
    const level=group?'records':facet?'clusters':'facets';
    const pgCount=group?Math.max(1,Math.ceil(group.ids.length/pageSize)):1;
    const pg=Math.min(pgCount,Math.max(1,parseInt(pageNumber,10)||1));
    const aggregates=group?[]:(facet?facet.groups:atlas.facets);
    const display=group ? group.ids.slice((pg-1)*pageSize,pg*pageSize).map(id=>index.get(id)).filter(Boolean) : project(aggregates,records);
    const open=id=> {
      if(group) location.hash='record/'+encodeURIComponent(id);
      else location.hash=(facet?url(facet.id,id):url(id)).slice(1);
    };
    const parentURL=group?url(facet.id):facet?(room==='graph-of-me'?'#brain':url()):null;
    const crumb=(u,label)=>buttonLink(u,label);
    const paths=[crumb(room==='graph-of-me'?'#brain':url(),'Whole sky')];
    if(facet)paths.push(crumb(url(facet.id),facet.title));
    if(group)paths.push(crumb(url(facet.id,group.id),group.title));
    const summary=group?display.length+' of '+group.ids.length+' memories':display.length+(facet?' topics':' regions');
    const stage=document.createElement('div');
    stage.className='atlas-stage';
    const header=document.createElement('nav');
    header.className='atlas-path';
    header.setAttribute('aria-label','Graph depth');
    header.innerHTML=paths.join('<span aria-hidden="true">/</span>')+'<small>'+esc(summary)+'</small>';
    const list=document.createElement('div');
    list.className='atlas-index';
    if (!group) {
      list.innerHTML='<div class="atlas-doors">'+aggregates.map(g=>'<a href="'+esc(facet?url(facet.id,g.id):url(g.id))+'">'+esc(g.title)+' <small>'+g.ids.length+'</small></a>').join('')+'</div>';
    } else {
      list.innerHTML='<div class="atlas-doors">'+display.map(r=>buttonLink('#record/'+r.id,r.title)).join('')+'</div>';
      if(pgCount>1) list.innerHTML+='<nav class="atlas-pages" aria-label="More memories">'+(pg>1?buttonLink(url(facet.id,group.id,pg-1),'← Previous'):'')+'<span>Page '+pg+' of '+pgCount+'</span>'+(pg<pgCount?buttonLink(url(facet.id,group.id,pg+1),'Next →'):'')+'</nav>';
    }
    root.replaceChildren(header,stage,list);
    if (group && (room === 'connections' || room === 'graph-of-me')) {
      return window.CreatureGraphs.mount(stage, room, display, {allRecords: records, focusId});
    }
    const wallOptions={embedded:room!=='wall',level,onEnter:open,onUp:parentURL?()=>{location.hash=parentURL.slice(1);}:undefined,allRecords:records,focusId};
    return window.CreatureWall.mount(stage,display,wallOptions);
  }
  window.CreatureAtlasView={mount};
})();
