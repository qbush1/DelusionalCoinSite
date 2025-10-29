
(function(){'use strict';
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  const toggle = $('.nav-toggle');
  const nav = document.querySelector('.site-nav');
  if(toggle && nav){
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true':'false');
    });
  }

  const y = document.getElementById('year');
  if(y) y.textContent = new Date().getFullYear();

  const fmtUSD = (n, opts={}) => new Intl.NumberFormat('en-US', { style:'currency', currency:'USD', ...opts }).format(Number(n || 0));
  const fmtCompact = (n) => new Intl.NumberFormat('en-US', { notation:'compact', maximumFractionDigits:2 }).format(Number(n||0));
  const fmtTime = (ms) => { if(!ms) return '--'; const d = new Date(Number(ms)); return d.toLocaleString(); };

  const API = 'https://api.delusionalcoin.org/api/delusional';
  async function loadLive() {
    try {
      const res = await fetch(API, { cache:'no-store' });
      if(!res.ok) throw new Error('HTTP '+res.status);
      const data = await res.json();
      const price = data.price;
      const mcap = data.market_cap;
      const fetched = data.fetched_at;

      ['#live-price','#tk-price','#t-price'].forEach(s=>{ const el=$(s); if(el) el.textContent = fmtUSD(price, { maximumFractionDigits: 8 }); });
      ['#live-mcap','#tk-mcap','#t-mcap'].forEach(s=>{ const el=$(s); if(el) el.textContent = fmtUSD(mcap, { maximumFractionDigits: 0 }); });
      ['#live-updated','#tk-updated'].forEach(s=>{ const el=$(s); if(el) el.textContent = fmtTime(fetched); });

      updateProgress(mcap);
      numberFlash(['#live-price','#tk-price','#t-price','#live-mcap','#tk-mcap','#t-mcap','#live-updated','#tk-updated']);

      setupTicker();
    } catch(err) {
      console.error('Live data error:', err);
      ['#live-price','#tk-price','#t-price','#live-mcap','#tk-mcap','#t-mcap','#live-updated','#tk-updated'].forEach(s=>{ const el=$(s); if(el && el.textContent==='--') el.textContent='N/A'; });
    }
  }

  function numberFlash(selectors) {
    const style = document.createElement('style');
    style.innerHTML = `.flash{ animation:flash .6s }@keyframes flash{0%{filter:brightness(1.25)}100%{filter:brightness(1)}}`;
    document.head.appendChild(style);
    selectors.forEach(sel=>{ const el=$(sel); if(!el) return; el.classList.add('flash'); setTimeout(()=>el.classList.remove('flash'), 600); });
  }

  function updateProgress(mcap) {
    const targets = [ [1_000_000, '#bar-1m', '#p1m-text'], [1_000_000_000, '#bar-1b', '#p1b-text'] ];
    targets.forEach(([target, barSel, textSel]) => {
      const bar = $(barSel), text = $(textSel);
      if(!bar || !text) return;
      const pct = Math.min(100, (Number(mcap||0) / target) * 100);
      bar.style.width = '0%';
      requestAnimationFrame(() => { bar.style.transition = 'width 1.2s cubic-bezier(.2,.8,.2,1)'; bar.style.width = pct.toFixed(2)+'%'; });
      const remaining = Math.max(0, target - Number(mcap||0));
      const needX = (Number(mcap||1) > 0) ? (target / Number(mcap)).toFixed(2) : '∞';
      text.textContent = `${fmtCompact(Number(mcap||0))} / ${fmtCompact(target)} · ${fmtCompact(remaining)} to go · ${needX}x`;
    });
  }

  function setupTicker(){
    const track = document.getElementById('ticker-track');
    if(!track) return;
    const children = Array.from(track.children);
    children.forEach(ch=> track.appendChild(ch.cloneNode(true)));
  }

  function initTilt(){
    const cards = $$('.tilt');
    cards.forEach(card => {
      let rID;
      function onMove(e){
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rx = (py - 0.5) * 8;
        const ry = (px - 0.5) * -8;
        cancelAnimationFrame(rID);
        rID = requestAnimationFrame(()=>{ card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; });
      }
      function onLeave(){ card.style.transform = 'rotateX(0) rotateY(0)'; }
      card.addEventListener('mousemove', onMove);
      card.addEventListener('mouseleave', onLeave);
    });
  }

  function initParticles(){
    const canvas = document.getElementById('particles');
    if(!canvas) return;
    const ctx = canvas.getContext('2d');
    let w,h, raf, particles=[];
    function resize(){
      w = canvas.width = canvas.offsetWidth;
      h = canvas.height = canvas.offsetHeight;
      particles = Array.from({length: 48}, () => ({ x: Math.random()*w, y: Math.random()*h, r: Math.random()*2+0.5, vx:(Math.random()-0.5)*0.2, vy:(Math.random()-0.5)*0.2 }));
    }
    function step(){
      ctx.clearRect(0,0,w,h);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      particles.forEach(p=>{
        p.x += p.vx; p.y += p.vy;
        if(p.x<0||p.x>w) p.vx*=-1;
        if(p.y<0||p.y>h) p.vy*=-1;
        ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill();
      });
      raf = requestAnimationFrame(step);
    }
    resize(); step();
    window.addEventListener('resize', ()=>{ cancelAnimationFrame(raf); resize(); step(); }, { passive:true });
  }

  function initGSAP(){
    if(!window.gsap || !window.ScrollTrigger) return;
    const mm = window.gsap.matchMedia();
    mm.add({
      isReduce: '(prefers-reduced-motion: reduce)',
      all: '(min-width: 0px)'
    }, (ctx)=>{
      const { isReduce } = ctx.conditions;
      if(isReduce) {
        document.querySelectorAll('.reveal').forEach(el=>{ el.style.opacity=1; el.style.transform='none'; });
        return;
      }
      gsap.registerPlugin(ScrollTrigger);
      gsap.utils.toArray('.reveal').forEach((el, i)=>{
        gsap.to(el, {
          opacity:1, y:0, duration:.7, ease:'power2.out',
          scrollTrigger: { trigger: el, start: 'top 85%' },
          delay: Math.min(i*0.06, .4)
        });
      });
    });
  }

  // Donation copy
  document.addEventListener('click', (e)=>{
    if(e.target && e.target.id === 'copy-address'){
      const addrEl = document.getElementById('donation-address');
      if(addrEl){
        const txt = addrEl.textContent.trim();
        if(navigator.clipboard){ navigator.clipboard.writeText(txt); }
        e.target.textContent = 'Copied!';
        setTimeout(()=>{ e.target.textContent = 'Copy Address'; }, 1200);
      }
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    initTilt();
    initParticles();
    initGSAP();
    loadLive();
  });
})();
