(() => {
  'use strict';
  const KEY = 'hendystore_consent_v1';
  const defaults = {necessary:true,analytics:false,advertising:false,updatedAt:null};
  const root = document.getElementById('cookieConsentRoot');
  if (!root) return;

  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved && typeof saved === 'object') return {...defaults,...saved,necessary:true};
    } catch (_) {}
    return null;
  }
  function write(value) {
    const consent = {...defaults,...value,necessary:true,updatedAt:new Date().toISOString()};
    try { localStorage.setItem(KEY,JSON.stringify(consent)); } catch (_) {}
    try {
      const secure = location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = KEY+'='+encodeURIComponent(JSON.stringify(consent))+'; Max-Age=15552000; Path=/; SameSite=Lax'+secure;
    } catch (_) {}
    window.dispatchEvent(new CustomEvent('hendy:consent-changed',{detail:consent}));
    banner.hidden = true;
    dialog.hidden = true;
  }
  root.innerHTML = [
    '<section class="consent-banner" id="consentBanner" role="region" aria-label="Cài đặt cookie" hidden>',
    '<h2 class="consent-title">Quyền riêng tư của bạn</h2>',
    '<p class="consent-copy">Hendy Store chỉ dùng cookie cần thiết để duy trì phiên đăng nhập và bảo mật. Phân tích và quảng cáo là tùy chọn, đang tắt mặc định. Bạn có thể đồng ý tất cả hoặc chỉ cho phép cookie cần thiết.</p>',
    '<div class="consent-actions">',
    '<button class="consent-button primary" data-consent-all type="button">Accept All</button>',
    '<button class="consent-button tonal" data-consent-necessary type="button">Only Necessary Cookies</button>',
    '<button class="consent-button" data-consent-settings type="button">Tùy chỉnh</button>',
    '</div></section>',
    '<section class="consent-dialog" id="consentDialog" role="dialog" aria-modal="true" aria-labelledby="consentSettingsTitle" hidden>',
    '<div class="consent-panel"><h2 id="consentSettingsTitle">Tùy chọn quyền riêng tư</h2>',
    '<p class="consent-copy">Bạn có thể thay đổi lựa chọn bất cứ lúc nào. Các nhóm không cần thiết sẽ tắt cho đến khi bạn đồng ý.</p>',
    '<div class="consent-option"><div><strong>Cookie cần thiết</strong><small>Phiên đăng nhập, bảo mật CSRF và lưu lựa chọn cookie.</small></div><input type="checkbox" checked disabled aria-label="Cookie cần thiết luôn bật"></div>',
    '<label class="consent-option"><span><strong>Phân tích</strong><small>Chỉ dành cho công cụ đo lường khi được tích hợp và có sự đồng ý.</small></span><input id="consentAnalytics" type="checkbox"></label>',
    '<label class="consent-option"><span><strong>Quảng cáo cá nhân hóa</strong><small>Chỉ dành cho nhà cung cấp quảng cáo khi được cấu hình.</small></span><input id="consentAds" type="checkbox"></label>',
    '<div class="consent-actions" style="margin-top:18px">',
    '<button class="consent-button primary" data-consent-save type="button">Lưu lựa chọn</button>',
    '<button class="consent-button" data-consent-necessary type="button">Chỉ cần thiết</button>',
    '<button class="consent-button" data-consent-all type="button">Đồng ý tất cả</button>',
    '</div></div></section>'
  ].join('');

  const banner = root.querySelector('#consentBanner');
  const dialog = root.querySelector('#consentDialog');
  function openSettings() {
    const saved = read() || defaults;
    root.querySelector('#consentAnalytics').checked = !!saved.analytics;
    root.querySelector('#consentAds').checked = !!saved.advertising;
    dialog.hidden = false;
    root.querySelector('#consentAnalytics').focus();
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.matches('[data-consent-all]'))write({necessary:true,analytics:true,advertising:true});
    if(button.matches('[data-consent-necessary]'))write(defaults);
    if(button.matches('[data-consent-settings]'))openSettings();
    if(button.matches('[data-consent-save]'))write({
      necessary:true,
      analytics:root.querySelector('#consentAnalytics').checked,
      advertising:root.querySelector('#consentAds').checked
    });
  });
  document.querySelectorAll('[data-cookie-settings]').forEach(button=>button.addEventListener('click',openSettings));
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.hidden=true;});
  const saved=read();
  if(!saved)banner.hidden=false;
  else window.dispatchEvent(new CustomEvent('hendy:consent-changed',{detail:saved}));
  // No analytics or ad tags are injected here. Integrations must subscribe
  // to hendy:consent-changed and honor the chosen consent groups.
})();