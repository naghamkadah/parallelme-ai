/* Isolated cinematic intro for ParallelMe AI. Does not change questionnaire logic. */
(() => {
  'use strict';
  const dictionary = {
    he: { titleA: 'שני מסלולים.', titleB: 'שני עתידים.', subtitle: 'איזה מסלול לימודים מתאים לעתיד שלכם?', start: 'התחילו את המסע', skip: 'דלגו על הפתיחה', kicker: 'PARALLELME AI · העתיד שלכם' },
    ar: { titleA: 'تخصصين.', titleB: 'مستقبلين.', subtitle: 'أي مسار دراسي ممكن يناسب مستقبلك؟', start: 'ابدأ رحلتك', skip: 'تخطَّ المقدمة', kicker: 'PARALLELME AI · مستقبلك' },
    en: { titleA: 'Two paths.', titleB: 'Two futures.', subtitle: 'Which field of study fits the future you want?', start: 'Begin your journey', skip: 'Skip intro', kicker: 'PARALLELME AI · YOUR FUTURE' }
  };
  const labels = { he: 'עברית', ar: 'العربية', en: 'English' };
  let lang = ['he', 'ar', 'en'].includes(document.documentElement.lang) ? document.documentElement.lang : 'he';
  function mount() {
    if (document.getElementById('parallelme-intro')) return;
    const overlay = document.createElement('section');
    overlay.id = 'parallelme-intro';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'ParallelMe AI opening video');
    overlay.innerHTML = `
      <video class="pmi-film" autoplay muted loop playsinline preload="metadata" aria-hidden="true">
        <source src="assets/intro-futures.mp4" type="video/mp4">
      </video>
      <div class="pmi-shade"></div><div class="pmi-glow"></div>
      <div class="pmi-header"><span class="pmi-logo">ParallelMe <span>AI</span></span><div class="pmi-langs" role="group" aria-label="Language">
      ${Object.entries(labels).map(([key,label]) => `<button type="button" class="pmi-lang" data-intro-lang="${key}" aria-pressed="${key === lang}">${label}</button>`).join('')}
      </div></div>
      <div class="pmi-content"><p class="pmi-label"></p><h1 class="pmi-title"><span class="pmi-title-a"></span><br><span class="pmi-gold pmi-title-b"></span></h1><p class="pmi-subtitle"></p><button type="button" class="pmi-start"><span class="pmi-start-text"></span><span aria-hidden="true">←</span></button></div>
      <button type="button" class="pmi-skip"></button>
      <button type="button" class="pmi-mute" aria-label="Enable video sound" aria-pressed="false" title="Sound on/off">🔇</button>`;
    document.body.appendChild(overlay);
    const video = overlay.querySelector('video');
    const buttons = overlay.querySelectorAll('[data-intro-lang]');
    const setText = () => {
      const t = dictionary[lang] || dictionary.he;
      overlay.lang = lang;
      overlay.dir = lang === 'en' ? 'ltr' : 'rtl';
      overlay.querySelector('.pmi-title-a').textContent = t.titleA;
      overlay.querySelector('.pmi-title-b').textContent = t.titleB;
      overlay.querySelector('.pmi-subtitle').textContent = t.subtitle;
      overlay.querySelector('.pmi-label').textContent = t.kicker;
      overlay.querySelector('.pmi-start-text').textContent = t.start;
      overlay.querySelector('.pmi-skip').textContent = t.skip;
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.introLang === lang)));
    };
    buttons.forEach(button => button.addEventListener('click', () => {
      lang = button.dataset.introLang;
      // Reuse the existing application's language controls when present.
      const existing = document.querySelector(`.lang-btn[data-lang="${lang}"]`);
      if (existing) existing.click();
      else { document.documentElement.lang = lang; document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl'; }
      setText();
    }));
    const close = () => {
      video.pause();
      video.removeAttribute('autoplay');
      document.documentElement.classList.remove('intro-is-visible');
      document.body.classList.remove('intro-is-visible');
      overlay.hidden = true;
      const firstQuestion = document.getElementById('question-text');
      if (firstQuestion) { firstQuestion.setAttribute('tabindex', '-1'); firstQuestion.focus({preventScroll: true}); }
    };
    overlay.querySelector('.pmi-start').addEventListener('click', close);
    overlay.querySelector('.pmi-skip').addEventListener('click', close);
    overlay.querySelector('.pmi-mute').addEventListener('click', e => {
      video.muted = !video.muted;
      e.currentTarget.textContent = video.muted ? '🔇' : '🔊';
      e.currentTarget.setAttribute('aria-pressed', String(!video.muted));
    });
    document.addEventListener('keydown', event => {
      if (!overlay.hidden && event.key === 'Escape') close();
    });
    document.documentElement.classList.add('intro-is-visible');
    document.body.classList.add('intro-is-visible');
    setText();
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { video.pause(); }
    else { const p=video.play(); if (p && p.catch) p.catch(() => {}); }
    overlay.querySelector('.pmi-start').focus({preventScroll:true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
