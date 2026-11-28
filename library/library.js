(() => {
'use strict';
const $ = selector => document.querySelector(selector);
const apiBase = new URL('/api.php', window.location.origin);
let csrfToken = '';

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[char]));

async function call(action, method='GET', body=null, retryCsrf=true) {
  const url = new URL(apiBase);
  url.searchParams.set('action', action);
  const headers = {Accept:'application/json'};
  if (method !== 'GET') {
    headers['Content-Type'] = 'application/json';
    if (csrfToken) headers['X-CSRF-Token'] = csrfToken;
  }
  try {
    if (window.HendyNeon?.getToken) {
      const token = await window.HendyNeon.getToken();
      if (token) headers.Authorization = 'Bearer ' + token;
    }
  } catch (_) {}
  const response = await fetch(url, {
    method, credentials:'same-origin', headers,
    body: body ? JSON.stringify(body) : undefined
  });
  let data;
  try { data = await response.json(); }
  catch (_) { throw new Error('Máy chủ trả về dữ liệu không hợp lệ.'); }
  if (response.status === 419 && method !== 'GET' && retryCsrf) {
    const refreshed = await call('me', 'GET', null, false);
    csrfToken = refreshed.data?.csrfToken || '';
    return call(action, method, body, false);
  }
  if (!response.ok || !data.ok) throw new Error(data.error || 'Yêu cầu thất bại.');
  if (data.data?.csrfToken) csrfToken = data.data.csrfToken;
  return data;
}
function imageUrl(value) {
  const source = String(value || '');
  if (source.startsWith('media:')) return '/api.php?action=media&file=' + encodeURIComponent(source.slice(6));
  if (/^https:\/\//i.test(source)) return source;
  return '../' + (source || 'images/dummy.png').replace(/^\/+/, '');
}
function getDeviceKey() {
  const keyName='hendy_store_device_key';
  try {
    let key=localStorage.getItem(keyName);
    if(!key){key=crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16))).map(x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem(keyName,key);}
    return key;
  } catch (_) { return Array.from(crypto.getRandomValues(new Uint8Array(16))).map(x=>x.toString(16).padStart(2,'0')).join(''); }
}
function detectCurrentDevice() {
  const ua=navigator.userAgent||'';
  const platform=navigator.userAgentData?.platform||navigator.platform||'';
  let kind='web';
  if(/Android/i.test(ua))kind='android';
  else if(/iPhone|iPad|iPod/i.test(ua)||(/Mac/i.test(platform)&&navigator.maxTouchPoints>1))kind='ios';
  else if(/Win/i.test(platform)||/Windows/i.test(ua))kind='windows';
  else if(/Mac/i.test(platform)||/Macintosh/i.test(ua))kind='macos';
  else if(/Linux/i.test(platform)||/Linux/i.test(ua))kind='linux';
  return {platform:kind,name:(platform||kind)+' · Browser'};
}
function deviceIcon(platform) {
  return ({windows:'desktop_windows',android:'phone_android',ios:'phone_iphone',macos:'laptop_mac',linux:'terminal',web:'language'})[platform]||'devices';
}
async function load() {
  try {
    const me = await call('me');
    csrfToken = me.data.csrfToken || '';
    const deviceInfo = detectCurrentDevice();
    const deviceKey = getDeviceKey();
    try { await call('devices','POST',{deviceKey,deviceName:deviceInfo.name,platform:deviceInfo.platform}); }
    catch (deviceError) { console.warn('[Hendy Store] Device registration:',deviceError.message); }
    const results = await Promise.all([
      call('store_library'),
      call('store_notifications'),
      call('store_download_history'),
      call('devices')
    ]);
    $('#libraryIdentity').textContent = me.data.user?.name || 'Tài khoản';
    $('#libraryContent').hidden = false;

    const devices = results[3].data || [];
    $('#libraryDevices').innerHTML = devices.length ? devices.map(device => (
      '<article class="store-library-item"><span class="material-symbols-rounded">' + escapeHtml(deviceIcon(device.platform)) +
      '</span><div><strong>' + escapeHtml(device.device_name) + '</strong><small>' + escapeHtml(device.platform) +
      ' · Hoạt động gần nhất: ' + escapeHtml(device.last_seen_at) + '</small></div><button class="button button-soft" type="button" data-revoke-device="' +
      Number(device.id) + '">Gỡ thiết bị</button></article>'
    )).join('') : '<p class="store-muted">Chưa có thiết bị được ghi nhận.</p>';

    const items = results[0].data || [];
    $('#libraryItems').innerHTML = items.length ? items.map(item => (
      '<article class="store-library-item"><img src="' + escapeHtml(imageUrl(item.icon)) + '" alt="">' +
      '<div><strong>' + escapeHtml(item.title) + '</strong><small>' + escapeHtml(item.developer) +
      '</small><p>Đã tải: ' + escapeHtml(item.downloaded_version || 'Chưa ghi nhận') +
      ' · Hiện tại: ' + escapeHtml(item.latest_version || item.current_version) + '</p>' +
      (item.update_available ? '<b class="store-update">Có phiên bản mới cho ' + escapeHtml(item.last_platform) + '</b>' : '') +
      '</div><a class="button button-soft" href="../apps/' + encodeURIComponent(item.slug) + '">' +
      (item.update_available ? 'Cập nhật' : 'Mở ứng dụng') + '</a></article>'
    )).join('') : '<p class="store-muted">Chưa có ứng dụng trong thư viện. Đăng nhập trước khi tải ứng dụng miễn phí để tự động lưu vào thư viện.</p>';

    const notices = results[1].data || [];
    $('#libraryNotifications').innerHTML = notices.length ? notices.map(item => (
      '<article class="store-notice ' + (item.read_at ? '' : 'unread') + '"><div><strong>' +
      escapeHtml(item.title) + '</strong><p>' + escapeHtml(item.message) + '</p><small>' +
      escapeHtml(item.created_at) + '</small></div>' +
      (item.read_at ? '' : '<button class="button button-soft" data-read="' + Number(item.id) + '" type="button">Đã đọc</button>') +
      '</article>'
    )).join('') : '<p class="store-muted">Chưa có thông báo mới.</p>';

    const history = results[2].data || [];
    $('#libraryHistory').innerHTML = history.length ? '<div class="store-history-list">' +
      history.map(item => '<div><span><b>' + escapeHtml(item.title) + '</b><small>' +
        escapeHtml(item.platform) + ' · ' + escapeHtml(item.version || 'Bản hiện tại') +
        '</small></span><small>' + escapeHtml(item.created_at) + '</small></div>').join('') +
      '</div>' : '<p class="store-muted">Chưa có lịch sử tải xuống.</p>';
  } catch (error) {
    $('#libraryIdentity').textContent = 'Chưa đăng nhập';
    $('#libraryLogin').hidden = false;
    const message = $('#libraryLogin').querySelector('p');
    if (message) message.textContent = error.message;
  }
}

$('#libraryDevices').addEventListener('click',async event=>{
  const button=event.target.closest('[data-revoke-device]');if(!button)return;
  if(!window.confirm('Gỡ thiết bị này khỏi danh sách? Phiên đăng nhập hiện tại không bị đăng xuất.'))return;
  try{await call('devices','DELETE',{id:Number(button.dataset.revokeDevice)});await load();}
  catch(error){alert(error.message);}
});
$('#libraryNotifications').addEventListener('click', async event => {
  const button = event.target.closest('[data-read]');
  if (!button) return;
  try {
    await call('store_notification_read', 'POST', {id:Number(button.dataset.read)});
    await load();
  } catch (error) { alert(error.message); }
});
$('#readAll').addEventListener('click', async () => {
  try {
    await call('store_notification_read', 'POST', {});
    await load();
  } catch (error) { alert(error.message); }
});
document.addEventListener('DOMContentLoaded', load);
})();