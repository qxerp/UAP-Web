// Translate explicitly marked bootstrap text; never rewrite application or user content.
(function () {
  function apply() {
    var messages = window.translations || {};
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (element) {
      var key = element.getAttribute('data-i18n');
      if (element.textContent === key && messages[key]) element.textContent = messages[key];
    });
  }

  function start() {
    if (window.translations) {
      apply();
      return;
    }
    var match = /(?:^|;\s*)i18n_langtag=([^;]*)/.exec(document.cookie || '');
    var language = 'zh-Hans';
    if (match) {
      try { language = decodeURIComponent(match[1]); } catch (error) { return; }
    }
    if (['en', 'ja', 'zh-Hant', 'vi', 'ms', 'ko'].indexOf(language) === -1) return;
    var match = /^\/(nocode|x-nocode)(?:\/|$)/.exec(window.location.pathname);
    var prefix = match ? '/' + match[1] : '';
    var script = document.createElement('script');
    script.src = prefix + '/staticfiles/lang/' + language + '/mdTranslation.js';
    script.onload = apply;
    document.head.appendChild(script);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
