function xRoute(){const t=location.hash.slice(1)||'home';const ids=['home','explore','memory','skillsp','growthp','workplacep','pricing'];if(!ids.includes(t))return;
for(const id of ids){const e=document.getElementById(id);if(e)e.hidden=id!==t;}
document.querySelectorAll('[data-nav]').forEach(a=>a.dataset.nav===t?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));window.scrollTo(0,0);}
window.addEventListener('hashchange',()=>setTimeout(xRoute,0));setTimeout(xRoute,0);
document.addEventListener('click',e=>{const b=e.target.closest('.a-nav');if(!b)return;const r=b.parentElement.querySelector('.a-rail');r.scrollBy({left:(b.classList.contains('r')?1:-1)*r.clientWidth*.6,behavior:'smooth'});});

document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)location.hash=b.dataset.go;});
