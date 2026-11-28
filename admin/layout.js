(() => {
'use strict';
const $=s=>document.querySelector(s);
let csrf='';
const api=new URL('/api.php',window.location.origin);
async function call(action,method='GET',payload=null,retry=true){
  const url=new URL(api);url.searchParams.set('action',action);
  const headers={Accept:'application/json'};
  if(method!=='GET'){headers['Content-Type']='application/json';if(csrf)headers['X-CSRF-Token']=csrf;}
  try{const token=window.HendyNeon?await window.HendyNeon.getToken():null;if(token)headers.Authorization='Bearer '+token;}catch(_){}
  const response=await fetch(url,{method,credentials:'same-origin',headers,body:payload?JSON.stringify(payload):undefined});
  let result;try{result=await response.json();}catch(_){throw new Error('Máy chủ trả dữ liệu không hợp lệ.');}
  if(response.status===419&&method!=='GET'&&retry){await load();return call(action,method,payload,false);}
  if(!response.ok||!result.ok)throw new Error(result.error||'Yêu cầu thất bại.');
  if(result.data?.csrfToken)csrf=result.data.csrfToken;
  return result;
}
function setForm(data){
 const form=$('#layoutForm');
 ['heroEyebrow','heroTitle','heroDescription','heroCtaLabel','heroImage','bannerTitle','bannerDescription','bannerImage'].forEach(key=>{form.elements[key].value=data[key]||'';});
 form.elements.showFeatured.checked=!!data.showFeatured;
 form.elements.showBanner.checked=!!data.showBanner;
}
async function load(){
 $('#layoutStatus').textContent='Đang tải cấu hình…';
 try{
  const boot=await call('bootstrap');
  csrf=boot.data?.csrfToken||'';
  if(boot.data?.user?.role!=='admin')throw new Error('Phiên quản trị đã hết hạn. Hãy đăng nhập lại.');
  const result=await call('admin_layout');
  setForm(result.data);
  $('#layoutStatus').textContent='Đã tải cấu hình hiện tại.';
 }catch(error){$('#layoutStatus').textContent=error.message;}
}
async function uploadImage(input,target){
 const file=input.files?.[0];if(!file)return;
 input.disabled=true;$('#layoutStatus').textContent='Đang tải ảnh vào Object Storage…';
 try{
  const data=new FormData();data.append('kind','media');data.append('file',file);
  const headers={Accept:'application/json'};if(csrf)headers['X-CSRF-Token']=csrf;
  try{const token=window.HendyNeon?await window.HendyNeon.getToken():null;if(token)headers.Authorization='Bearer '+token;}catch(_){}
  const response=await fetch('/api.php?action=admin_upload',{method:'POST',credentials:'same-origin',headers,body:data});
  const result=await response.json();if(!response.ok||!result.ok)throw new Error(result.error||'Không tải được ảnh.');
  $('#layoutForm').elements[target].value=result.data.path;
  $('#layoutStatus').textContent='Ảnh đã được tải lên. Hãy lưu bố cục để áp dụng.';
 }catch(error){$('#layoutStatus').textContent=error.message;}
 finally{input.disabled=false;input.value='';}
}
$('#layoutForm').addEventListener('submit',async event=>{
 event.preventDefault();const form=event.currentTarget;
 const payload=Object.fromEntries(new FormData(form).entries());
 payload.showFeatured=form.elements.showFeatured.checked;
 payload.showBanner=form.elements.showBanner.checked;
 $('#saveLayout').disabled=true;$('#layoutStatus').textContent='Đang lưu…';
 try{const result=await call('admin_layout','PUT',payload);setForm(result.data);$('#layoutStatus').textContent='Đã lưu bố cục. Tải lại website để xem thay đổi.';}
 catch(error){$('#layoutStatus').textContent=error.message;}
 finally{$('#saveLayout').disabled=false;}
});
$('#reloadLayout').addEventListener('click',load);
$('#heroImageFile').addEventListener('change',()=>uploadImage($('#heroImageFile'),'heroImage'));
$('#bannerImageFile').addEventListener('change',()=>uploadImage($('#bannerImageFile'),'bannerImage'));
document.addEventListener('DOMContentLoaded',load);
})();