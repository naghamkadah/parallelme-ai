/* ParallelMe — mount cinematic journey after the original opening film.
   This adds the new experience without replacing existing app.js or intro.js. */
(function(){
  'use strict';
  function launch(){
    if (document.getElementById('pm-cinematic-frame')) return;
    const frame=document.createElement('iframe');
    frame.id='pm-cinematic-frame';
    frame.title='ParallelMe AI — Future Journey';
    const active=document.querySelector('.lang-btn.active');
    const lang=(active&&active.dataset.lang)||document.documentElement.lang||'ar';
    frame.src='parallelme-journey.html?lang='+encodeURIComponent(lang);
    frame.setAttribute('allow','autoplay');
    frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;background:#061b18;z-index:600;';
    document.body.appendChild(frame);
    document.documentElement.classList.add('pm-cinematic-active');
    document.body.classList.add('pm-cinematic-active');
  }
  document.addEventListener('click',function(event){
    if (event.target.closest('.pmi-start,.pmi-skip')) {
      // Let the existing intro.js finish hiding its original film first.
      requestAnimationFrame(()=>requestAnimationFrame(launch));
    }
  },true);
  // Manual recovery if the original intro is skipped on a returning visit.
  window.pmOpenCinematicJourney=launch;
  const style=document.createElement('style');
  style.textContent=`
    html.pm-cinematic-active,body.pm-cinematic-active{overflow:hidden!important}
    body.pm-cinematic-active .app-shell,body.pm-cinematic-active #future-doors-btn,
    body.pm-cinematic-active #future-portal{display:none!important}
    body.pm-cinematic-active #video-modal:not([hidden]){z-index:2000000!important}
    @media(max-width:700px){#pm-cinematic-frame{height:100dvh!important}}
  `;
  document.head.appendChild(style);
})();
