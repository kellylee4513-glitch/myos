function xRoute(){const t=location.hash.slice(1)||'home';const ids=['home','explore','memory','skillsp','growthp'];if(!ids.includes(t))return;
for(const id of ids){const e=document.getElementById(id);if(e)e.hidden=id!==t;}
document.querySelectorAll('[data-nav]').forEach(a=>a.dataset.nav===t?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));window.scrollTo(0,0);}
window.addEventListener('hashchange',()=>setTimeout(xRoute,0));setTimeout(xRoute,0);
