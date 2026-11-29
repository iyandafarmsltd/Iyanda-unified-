
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';

const SUPABASE_URL='https://cvtgsisxjkgkxnjfhswf.supabase.co';
const SUPABASE_KEY='sb_publishable_xl6PKxVJea0HetibuqsuoA_rNAy_t72';
const supabase=createClient(SUPABASE_URL,SUPABASE_KEY);
const WA='2347043071733';
let availableRewardPoints=0;
let user=null,session=null,products=[],cart=JSON.parse(localStorage.getItem('iyanda_cart')||'{}'),activeCategory='All',activeSellerId=null,activeSellerName='',authMode='signin',conversationId=null,gameDone=false;
const initialParams=new URLSearchParams(location.search);if(initialParams.get('ref')){localStorage.setItem('iyanda_pending_ref',initialParams.get('ref').toLowerCase());const source=initialParams.get('src');localStorage.setItem('iyanda_pending_ref_source',['seller_store','product_share','direct_invite'].includes(source)?source:'share_link')}const sharedStore=initialParams.get('store');const sharedProduct=initialParams.get('product');
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=(n,currency='NGN')=>{if(n==null)return 'Price on request';const code=/^[A-Z]{3}$/.test(currency||'')?currency:'NGN';try{return new Intl.NumberFormat(undefined,{style:'currency',currency:code,maximumFractionDigits:2}).format(Number(n))}catch{return code+' '+Number(n).toFixed(2)}};
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3000)}
function modal(id,show=true){$('#'+id).classList.toggle('show',show)}
function wa(text){window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(text),'_blank','noopener')}
function saveCart(){localStorage.setItem('iyanda_cart',JSON.stringify(cart));$('#cartCount').textContent=Object.values(cart).reduce((a,b)=>a+b,0)}
function isAdmin(){return user?.app_metadata?.role==='admin'}

const NIGERIA_STATES=["Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno","Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","Gombe","Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto","Taraba","Yobe","Zamfara","Federal Capital Territory"];
let nationalCoverageRows=[];
function renderNationalCoverage(){
 const query=($('#nationalCoverageSearch')?.value||'').trim().toLowerCase();
 const rows=nationalCoverageRows.filter(x=>x.region.toLowerCase().includes(query));
 const active=nationalCoverageRows.filter(x=>x.is_active&&x.service_status==='available').length;
 const quote=nationalCoverageRows.filter(x=>x.is_active&&x.service_status==='quote_required').length;
 const paused=nationalCoverageRows.filter(x=>x.is_active&&x.service_status==='temporarily_unavailable').length;
 $('#nationalCoverageSummary').innerHTML='<div class="admin-row"><b>'+nationalCoverageRows.length+'</b><br><span class="muted">States & FCT listed</span></div><div class="admin-row"><b>'+active+'</b><br><span class="muted">Confirmed delivery areas</span></div><div class="admin-row"><b>'+quote+'</b><br><span class="muted">Quote required</span></div><div class="admin-row"><b>'+paused+'</b><br><span class="muted">Temporarily unavailable</span></div>';
 $('#nationalCoverageList').innerHTML=rows.map(x=>'<article class="feature"><div class="emoji">📍</div><h3>'+esc(x.region)+'</h3><p><span class="availability-status">'+esc(x.is_active?(x.service_status==='available'?'Delivery available':x.service_status==='temporarily_unavailable'?'Temporarily unavailable':'Quote required · contact Iyanda'):'Not active yet · expansion area')+'</span></p><p class="muted">'+(x.is_active&&x.service_status==='available'?(x.delivery_fee===null?'Delivery fee confirmed at checkout':'Delivery fee: '+esc(x.currency)+' '+esc(x.delivery_fee)):'Please contact Iyanda to confirm service for this location')+'</p></article>').join('')||'<p class="muted">No state matches that search.</p>';
}
async function loadNationalCoverage(){
 if(user)loadMyDeliveryPartnerApplications();
 const box=$('#nationalCoverageList');if(!box)return;
 const {data,error}=await supabase.from('delivery_zones').select('region,country_code,is_active,service_status,delivery_fee,currency,city').eq('country_code','NG').is('city',null);
 if(error){box.textContent='Coverage information is temporarily unavailable. Please contact Iyanda to confirm your location.';return}
 const byState=new Map((data||[]).map(x=>[(x.region||'').toLowerCase(),x]));
 nationalCoverageRows=NIGERIA_STATES.map(region=>{const z=byState.get(region.toLowerCase());return {region,is_active:!!z?.is_active,service_status:z?.service_status||'quote_required',delivery_fee:z?.delivery_fee??null,currency:z?.currency||'NGN'}});
 renderNationalCoverage();
}
$('#nationalCoverageSearch').addEventListener('input',renderNationalCoverage);


async function loadMyDeliveryPartnerApplications(){
 const box=$('#dpMyApplications');if(!box||!user)return;
 const {data,error}=await supabase.from('delivery_partner_applications').select('business_name,status,region,city,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(5);
 if(error){box.textContent='Your applications could not be loaded.';return}
 box.innerHTML=(data||[]).map(a=>'<p>Application: <b>'+esc(a.business_name)+'</b> · '+esc(a.status.replaceAll('_',' '))+' · '+esc(a.city)+', '+esc(a.region)+'</p>').join('')||'Your submitted applications will appear here.';
}
$('#deliveryPartnerApplicationForm').addEventListener('submit',async e=>{
 e.preventDefault();if(!user){toast('Please sign in before applying.');openAuth();return}
 const form=e.currentTarget,fd=new FormData(form),button=$('#dpSubmit'),feedback=$('#dpFeedback');
 const payload={user_id:user.id,business_name:String(fd.get('business_name')||'').trim(),contact_name:String(fd.get('contact_name')||'').trim(),phone:String(fd.get('phone')||'').trim(),email:String(fd.get('email')||'').trim()||null,service_type:String(fd.get('service_type')),country_code:'NG',region:String(fd.get('region')),city:String(fd.get('city')||'').trim(),vehicle_types:String(fd.get('vehicle_types')||'').split(',').map(x=>x.trim()).filter(Boolean),capacity_notes:String(fd.get('capacity_notes')||'').trim()||null};
 if(!payload.business_name||!payload.contact_name||payload.phone.length<7||!NIGERIA_STATES.includes(payload.region)||!payload.city){feedback.textContent='Complete the required fields and choose a valid state.';return}
 button.disabled=true;feedback.textContent='Submitting application…';
 try{const {error}=await supabase.from('delivery_partner_applications').insert(payload);if(error)throw error;feedback.textContent='Application received. Iyanda will review your details before activation.';form.reset();await loadMyDeliveryPartnerApplications()}catch(err){feedback.textContent=err.message||'Could not submit your application. Please try again.'}finally{button.disabled=false}
});
async function loadDeliveryPartnerApplicationsAdmin(){
 if(!isAdmin())return;const box=$('#deliveryPartnerApplicationsAdmin');if(!box)return;
 const {data,error}=await supabase.from('delivery_partner_applications').select('*').order('created_at',{ascending:false}).limit(100);
 if(error){box.textContent='Applications could not be loaded: '+error.message;return}
 box.innerHTML=(data||[]).map(a=>'<article class="admin-row"><b>'+esc(a.business_name)+'</b> · '+esc(a.status)+'<br>'+esc(a.contact_name)+' · '+esc(a.phone)+' · '+esc(a.email||'No email')+'<br>'+esc([a.city,a.region,'Nigeria'].join(', '))+'<br>Type: '+esc(a.service_type)+' · Vehicles: '+esc((a.vehicle_types||[]).join(', ')||'Not specified')+'<p>'+esc(a.capacity_notes||'No capacity notes')+'</p><small class="muted">Applied '+new Date(a.created_at).toLocaleString('en-NG')+'</small><div class="daily-actions"><button class="btn small" type="button" data-dp-review="under_review" data-dp-id="'+a.id+'">Review</button><button class="btn small" type="button" data-dp-review="approved" data-dp-id="'+a.id+'">Approve & register</button><button class="btn small outline" type="button" data-dp-review="rejected" data-dp-id="'+a.id+'">Reject</button></div></article>').join('')||'<p class="muted">No delivery partner applications yet.</p>';
}
async function loadDeliveryPartnersAdmin(){
 if(!isAdmin())return;const box=$('#deliveryPartnersAdmin');if(!box)return;
 const {data,error}=await supabase.from('delivery_partners').select('id,name,service_type,contact_name,phone,email,coverage_country_code,coverage_region,coverage_city,integration_status,is_active').order('name');
 if(error){box.textContent='Delivery partners could not be loaded: '+error.message;return}
 box.innerHTML=(data||[]).map(p=>'<article class="admin-row"><b>'+esc(p.name)+'</b> · '+(p.is_active?'Active':'Inactive')+'<br>'+esc([p.coverage_city,p.coverage_region,p.coverage_country_code].filter(Boolean).join(', '))+'<br>'+esc(p.service_type)+' · '+esc(p.phone||'No phone')+' · '+esc(p.integration_status)+'<div class="daily-actions"><button type="button" class="btn small light" data-dp-toggle="'+p.id+'" data-active="'+(!p.is_active)+'">'+(p.is_active?'Deactivate':'Activate')+'</button></div></article>').join('')||'<p class="muted">No registered delivery partners. Review applications above.</p>';
}
document.addEventListener('click',async e=>{
 const review=e.target.closest('[data-dp-review]');if(review){if(!isAdmin())return;review.disabled=true;const id=review.dataset.dpId,status=review.dataset.dpReview;try{
  const {data:application,error:readError}=await supabase.from('delivery_partner_applications').select('*').eq('id',id).single();if(readError)throw readError;
  let partnerId=application.delivery_partner_id;
  if(status==='approved'&&!partnerId){const {data:partner,error:partnerError}=await supabase.from('delivery_partners').insert({name:application.business_name,service_type:application.service_type,contact_name:application.contact_name,phone:application.phone,email:application.email,coverage_country_code:'NG',coverage_region:application.region,coverage_city:application.city,auth_user_id:application.user_id,integration_status:'manual',is_active:false}).select('id').single();if(partnerError)throw partnerError;partnerId=partner.id}else if(status==='approved'&&partnerId){const {error:linkError}=await supabase.from('delivery_partners').update({auth_user_id:application.user_id}).eq('id',partnerId);if(linkError)throw linkError}
  const {error}=await supabase.from('delivery_partner_applications').update({status,delivery_partner_id:partnerId,reviewed_by:user.id,reviewed_at:new Date().toISOString()}).eq('id',id);if(error)throw error;
  toast(status==='approved'?'Partner registered inactive. Verify documents and activate when ready.':'Application updated.');await loadDeliveryPartnerApplicationsAdmin();await loadDeliveryPartnersAdmin();
 }catch(err){toast(err.message||'Could not update application.')}finally{review.disabled=false}}
 const toggle=e.target.closest('[data-dp-toggle]');if(toggle){if(!isAdmin())return;toggle.disabled=true;try{const {error}=await supabase.from('delivery_partners').update({is_active:toggle.dataset.active==='true'}).eq('id',toggle.dataset.dpToggle);if(error)throw error;await loadDeliveryPartnersAdmin();toast('Partner status updated.')}catch(err){toast(err.message||'Could not update partner.')}finally{toggle.disabled=false}}
});

async function loadProducts(){
 const {data,error}=await supabase.from('products').select('id,name,slug,description,category,price,currency,stock_quantity,image_url,is_active,seller_id').eq('is_active',true).order('created_at',{ascending:false});
 if(error){$('#products').innerHTML='<div class="empty"><b>Catalogue temporarily unavailable</b>Please contact us on WhatsApp for current products and availability.</div>';return}
 products=data||[];if(sharedProduct){const target=products.find(p=>p.slug===sharedProduct);if(target)$('#productSearch').value=target.name}renderFilters();renderProducts();loadSellerDirectory();if(isAdmin())renderAdminProducts();
}
async function loadSellerDirectory(){const box=$("#sellerDirectory");if(!box)return;const {data,error}=await supabase.from("seller_profiles").select("id,store_name,store_slug,description,business_category,country_name,region,city").eq("status","approved").order("store_name");if(error){box.textContent="Store directory is temporarily unavailable.";return}if(sharedStore){const linked=(data||[]).find(store=>store.store_slug===sharedStore);if(linked){activeSellerId=linked.id;activeSellerName=linked.store_name;renderFilters();renderProducts();document.querySelector('#shop').scrollIntoView({behavior:'smooth'})}}box.innerHTML=(data||[]).map(store=>'<article class="feature"><div class="emoji">🏪</div><h3>'+esc(store.store_name)+'</h3><p>'+esc(store.business_category)+' · '+esc([store.city,store.region,store.country_name].filter(Boolean).join(", "))+'</p><p>'+esc(store.description||"Approved Iyanda marketplace seller")+'</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn small light" data-store-filter="'+store.id+'" data-store-name="'+esc(store.store_name)+'">View store products</button><button type="button" class="btn small outline" data-store-share="'+esc(store.store_slug)+'" data-store-label="'+esc(store.store_name)+'">Share store</button></div></article>').join("")||'<p class="muted">No approved sellers have opened a store yet. Businesses can apply above.</p>'}
function renderFilters(){const cats=['All',...new Set(products.map(p=>p.category).filter(Boolean))];$('#filters').innerHTML=cats.map(c=>'<button type="button" class="chip '+(c===activeCategory?'active':'')+'" data-cat="'+esc(c)+'" aria-pressed="'+(c===activeCategory)+'">'+esc(c)+'</button>').join('')+(activeSellerId?'<button type="button" class="chip active" data-clear-store>All sellers</button>':'')}
function renderProducts(){
 const q=$('#productSearch').value.trim().toLowerCase();
 const list=products.filter(p=>(activeCategory==='All'||p.category===activeCategory)&&(!activeSellerId||p.seller_id===activeSellerId)&&[p.name,p.description,p.category].join(' ').toLowerCase().includes(q));
 $('#productResultCount').textContent=list.length+' '+(list.length===1?'product':'products')+' shown'+(activeSellerName?' · Store: '+activeSellerName:'');
 if(!list.length){$('#products').innerHTML='<div class="empty"><b>'+(products.length?'No matching products':'No listed products yet')+'</b>'+(products.length?'Try another search term or category.':'We are updating the catalogue. Contact Iyanda for the current product list, prices and availability.')+'<br><br><a class="btn small" href="https://wa.me/'+WA+'?text='+encodeURIComponent('Hello Iyanda, please share your current product catalogue and prices.')+'">Request product list on WhatsApp</a></div>';return}
 $('#products').innerHTML=list.map(p=>{const stock=Math.max(0,Number(p.stock_quantity)||0),available=stock>0;const category=String(p.category||'');return '<article class="product"><div class="product-visual">'+(p.image_url?'<img src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'" loading="lazy">':(category.toLowerCase().includes('poultry')?'🐓':category.toLowerCase().includes('feed')?'🌾':'🥬'))+'</div><div class="product-body"><div class="product-category">'+esc(category||'Farm product')+'</div><h3>'+esc(p.name)+'</h3>'+(p.seller_id?'<div class="stock">Sold by an approved Iyanda seller</div>':'<div class="stock">Iyanda marketplace</div>')+'<p>'+esc(p.description||'Contact us for product details and availability.')+'</p><div class="product-foot"><div><div class="price">'+money(p.price,p.currency)+'</div><div class="stock">'+(available?esc(stock)+' in stock':'<span class="availability-status" aria-label="Currently unavailable">Currently unavailable · ask about restock</span>')+'</div></div><button type="button" class="btn small" data-add="'+esc(p.id)+'" aria-label="'+(available?'Add ':'Ask about stock for ')+esc(p.name)+'">'+(available?'Add to cart':'Ask about stock')+'</button><button type="button" class="btn small outline" data-product-share="'+esc(p.slug)+'" data-product-label="'+esc(p.name)+'">Share</button></div></div></article>'}).join('');
}
function renderCart(){
 const rows=Object.entries(cart).map(([id,qty])=>({p:products.find(x=>x.id===id),qty})).filter(x=>x.p);
 const currencies=[...new Set(rows.map(x=>x.p.currency||'NGN'))];const mixedCurrencies=currencies.length>1;const currency=currencies[0]||'NGN';const total=rows.reduce((sum,x)=>sum+(x.p.price==null?0:Number(x.p.price)*x.qty),0);
 $('#cartItems').innerHTML=rows.length?rows.map(({p,qty})=>'<div class="cart-row"><div><b>'+esc(p.name)+'</b><div class="muted" style="font-size:12px">'+money(p.price,p.currency)+' × '+qty+'</div></div><div class="qty"><button data-qty="'+p.id+'" data-delta="-1">−</button><b>'+qty+'</b><button data-qty="'+p.id+'" data-delta="1">+</button></div></div>').join(''):'<div class="empty"><b>Your cart is empty</b>Add products from the catalogue.</div>';
 $('#cartTotal').textContent=mixedCurrencies?'Separate currencies — split your cart to continue':money(total,currency);
 $('#cartNote').textContent=mixedCurrencies?'Your cart contains more than one currency. Remove items until only one currency remains, then place separate orders.':rows.some(x=>x.p.price==null)?'Some products require a confirmed quotation. We will send your enquiry to WhatsApp instead of charging an estimated price.':'Currency: '+currency+'. Delivery fee, if applicable, will be confirmed by the team.';
 $('#checkoutForm').classList.toggle('hidden',!rows.length||mixedCurrencies);
}
function openAuth(){modal('authModal');$('#authNotice').textContent=''}
function setAuthMode(mode){authMode=mode;$('#authTitle').textContent=mode==='signin'?'Sign in':'Create your account';$('#authSubmit').textContent=mode==='signin'?'Sign in':'Create account';$('#authSwitchText').textContent=mode==='signin'?'New here?':'Already have an account?';$('#authSwitch').textContent=mode==='signin'?'Create account':'Sign in';$('#authForm [name=password]').autocomplete=mode==='signin'?'current-password':'new-password'}
let customerAddresses=[];
function addressText(a){return [a.address_line1,a.address_line2,a.city,a.region,a.postal_code,a.country_name].filter(Boolean).join(', ')}
async function loadCustomerAddresses(){
 if(!user)return;const box=$('#customerAddresses');box.innerHTML='<p class="muted">Loading saved addresses…</p>';
 const {data,error}=await supabase.from('customer_addresses').select('id,label,recipient_name,phone,country_code,country_name,region,city,postal_code,address_line1,address_line2,delivery_instructions,is_default').eq('user_id',user.id).order('is_default',{ascending:false}).order('created_at',{ascending:false});
 if(error){box.innerHTML='<p class="muted">Saved addresses are temporarily unavailable.</p>';return}
 customerAddresses=data||[];
 box.innerHTML=customerAddresses.length?customerAddresses.map(a=>'<div class="admin-row"><b>'+esc(a.label)+(a.is_default?' · Default':'')+'</b><br>'+esc(a.recipient_name)+' · '+esc(a.phone)+'<br><span class="muted">'+esc(addressText(a))+'</span><br><button type="button" class="btn light small" data-address-default="'+esc(a.id)+'" '+(a.is_default?'disabled':'')+'>Make default</button> <button type="button" class="btn light small" data-address-delete="'+esc(a.id)+'">Delete</button></div>').join(''):'<p class="muted">No saved addresses yet. Add one below for faster checkout.</p>';
 const select=$('#savedCheckoutAddress');const prior=select.value;select.innerHTML='<option value="">Enter address manually</option>'+customerAddresses.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.label+' — '+a.city+', '+a.country_name+(a.is_default?' (Default)':''))+'</option>').join('');if(customerAddresses.some(a=>a.id===prior))select.value=prior;
}
$('#savedAddressForm').addEventListener('submit',async e=>{
 e.preventDefault();if(!user)return;const f=new FormData(e.currentTarget),btn=$('#savedAddressSubmit'),country_code=String(f.get('country_code')||'NG'),country_name=$('#savedAddressCountry').selectedOptions[0]?.textContent||'Nigeria';
 const payload={user_id:user.id,label:String(f.get('label')||'Home').trim(),recipient_name:String(f.get('recipient_name')||'').trim(),phone:String(f.get('phone')||'').trim(),country_code,country_name,region:String(f.get('region')||'').trim()||null,city:String(f.get('city')||'').trim(),postal_code:String(f.get('postal_code')||'').trim()||null,address_line1:String(f.get('address_line1')||'').trim(),address_line2:String(f.get('address_line2')||'').trim()||null,delivery_instructions:String(f.get('delivery_instructions')||'').trim()||null,is_default:f.get('is_default')==='on'};
 if(!payload.label||!payload.recipient_name||!payload.phone||!payload.city||!payload.address_line1){toast('Complete the required address fields.');return}
 btn.disabled=true;btn.textContent='Saving…';try{
 if(payload.is_default){const {error:clearError}=await supabase.from('customer_addresses').update({is_default:false}).eq('user_id',user.id);if(clearError)throw clearError}
 const {error}=await supabase.from('customer_addresses').insert(payload);if(error)throw error;
 e.currentTarget.reset();$('#savedAddressLabel').value='Home';toast('Address saved securely.');await loadCustomerAddresses();
 }catch(err){toast('Address could not be saved: '+(err.message||'Please try again.'))}finally{btn.disabled=false;btn.textContent='Save address'}
});
$('#customerAddresses').addEventListener('click',async e=>{
 const def=e.target.closest('[data-address-default]'),del=e.target.closest('[data-address-delete]');if(!def&&!del)return;
 const id=(def||del).dataset.addressDefault||(def||del).dataset.addressDelete;
 try{
 if(del){const {error}=await supabase.from('customer_addresses').delete().eq('id',id).eq('user_id',user.id);if(error)throw error;toast('Address deleted.')}
 else{const {error:clearError}=await supabase.from('customer_addresses').update({is_default:false}).eq('user_id',user.id);if(clearError)throw clearError;const {error}=await supabase.from('customer_addresses').update({is_default:true}).eq('id',id).eq('user_id',user.id);if(error)throw error;toast('Default address updated.')}
 await loadCustomerAddresses();
 }catch(err){toast('Address update failed: '+(err.message||'Please try again.'))}
});

async function refreshCheckoutZone(){
 const status=$('#deliveryZoneStatus');
 if($('#fulfilmentMethod').value==='collection'){status.textContent='Collection selected. No delivery fee will be added.';return}
 const country=$('#checkoutCountryCode').value.trim().toUpperCase(),region=$('#checkoutRegion').value.trim(),city=$('#checkoutCity').value.trim(),postal=$('#checkoutPostalCode').value.trim();
 if(!/^[A-Z]{2}$/.test(country)||!city){status.textContent='Enter the delivery country code and city to check service availability and fee.';return}
 status.textContent='Checking configured delivery zones…';
 const {data,error}=await supabase.from('delivery_zones').select('id,zone_name,country_code,region,city,postal_code_prefix,currency,delivery_fee,doorstep_extra_max,estimated_min_days,estimated_max_days,service_status').eq('country_code',country).eq('is_active',true);
 if(error){status.textContent='Zone check unavailable. The server will still verify the destination when the order is submitted.';return}
 const norm=s=>String(s||'').trim().toLowerCase();
 const zip=postal.replace(/\s/g,'').toUpperCase();
 const matches=(data||[]).filter(z=>(!z.region||norm(z.region)===norm(region))&&(!z.city||norm(z.city)===norm(city))&&(!z.postal_code_prefix||zip.startsWith(String(z.postal_code_prefix).replace(/\s/g,'').toUpperCase())));
 matches.sort((a,b)=>(String(b.postal_code_prefix||'').length-String(a.postal_code_prefix||'').length)+((b.city?1:0)-(a.city?1:0))+((b.region?1:0)-(a.region?1:0)));
 const zone=matches[0];
 if(!zone){status.textContent='Order and Paystack payment can proceed. Iyanda will contact you on WhatsApp to arrange the delivery fee.';return}
 
 const weight=$('#checkoutParcelWeight')?.value||'0_2kg',deliveryType=$('#checkoutDeliveryType')?.value||'terminal_pickup';
 
 const calculatedFee=Number(zone.delivery_fee||0)+(deliveryType==='doorstep'?Number(zone.doorstep_extra_max||2500):0);
 status.textContent='Zone: '+zone.zone_name+' · '+(deliveryType==='doorstep'?'Doorstep delivery':'Terminal pickup')+' fee: '+money(calculatedFee,zone.currency)+(zone.estimated_min_days!=null&&zone.estimated_max_days!=null?' · Estimated '+zone.estimated_min_days+'–'+zone.estimated_max_days+' days':'')+'. Fee will be calculated securely when you submit your order.';
}
$('#savedCheckoutAddress').addEventListener('change',async e=>{
 const a=customerAddresses.find(x=>x.id===e.target.value);
 if(!a){await refreshCheckoutZone();return}
 $('#checkoutName').value=a.recipient_name||'';
 $('#checkoutPhone').value=a.phone||'';
 $('#checkoutAddress').value=addressText(a)+(a.delivery_instructions?'\nInstructions: '+a.delivery_instructions:'');
 $('#checkoutCountryCode').value=(a.country_code||'NG').toUpperCase();
 $('#checkoutRegion').value=a.region||'';
 $('#checkoutCity').value=a.city||'';
 $('#checkoutPostalCode').value=a.postal_code||'';
 await refreshCheckoutZone();
});
['checkoutCountryCode','checkoutRegion','checkoutCity','checkoutPostalCode','checkoutDeliveryType','checkoutParcelWeight'].forEach(id=>$('#'+id).addEventListener('change',refreshCheckoutZone));
$('#fulfilmentMethod').addEventListener('change',async()=>{
 const delivery=$('#fulfilmentMethod').value==='delivery';
 $('#deliveryTypeField').style.display=delivery?'':'none';$('#parcelWeightField').style.display=delivery?'':'none';
 ['checkoutCountryCode','checkoutCity'].forEach(id=>$('#'+id).required=delivery);
 await refreshCheckoutZone();
});
async function loadCustomerSupportHistory(){if(!user)return;const box=$('#customerSupportHistory');box.innerHTML='<p class="muted">Loading support requests…</p>';const {data,error}=await supabase.from('support_messages').select('id,reference_code,subject,message,status,admin_response,replied_at,created_at,updated_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(25);if(error){box.innerHTML='<p class="muted">Support history is temporarily unavailable.</p>';return}if(!data?.length){box.innerHTML='<p class="muted">No support requests yet.</p>';return}const ids=data.map(x=>x.id),{data:events}=await supabase.from('support_message_events').select('support_message_id,event_type,old_status,new_status,note,created_at').in('support_message_id',ids).order('created_at',{ascending:true});const byId={};(events||[]).forEach(x=>(byId[x.support_message_id]??=[]).push(x));box.innerHTML=data.map(m=>'<article class="admin-row"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>'+esc(m.subject||'Support request')+'</b><span class="pill">'+esc(m.status.replaceAll('_',' '))+'</span></div><span class="muted">Reference: <b>'+esc(m.reference_code||String(m.id).slice(0,8).toUpperCase())+'</b> · Submitted '+new Date(m.created_at).toLocaleDateString('en-NG',{dateStyle:'medium'})+'</span><p>'+esc(m.message)+'</p>'+(m.admin_response?'<div style="background:#f1f5ef;border-radius:10px;padding:12px;margin-top:8px"><b>Iyanda Support response</b><p>'+esc(m.admin_response)+'</p><small class="muted">'+(m.replied_at?'Replied '+new Date(m.replied_at).toLocaleString('en-NG'):'')+'</small></div>':'<p class="muted">Our team has not replied yet.</p>')+'<details><summary>Request activity</summary><div class="daily-list">'+((byId[m.id]||[]).map(ev=>'<div class="daily-item"><b>'+esc(ev.event_type.replaceAll('_',' '))+'</b><br><small class="muted">'+new Date(ev.created_at).toLocaleString('en-NG')+'</small>'+(ev.new_status?'<p>Status: '+esc(ev.new_status.replaceAll('_',' '))+'</p>':'')+(ev.event_type==='response_added'&&ev.note?'<p>'+esc(ev.note)+'</p>':'')+'</div>').join('')||'<p class="muted">No activity recorded.</p>')+'</div></details></article>').join('')}
async function loadDeliveryPartnerPortal(){
 const panel=$('#deliveryPartnerPortal');if(!panel||!user)return;
 const {data:partner,error}=await supabase.from('delivery_partners').select('id,name,is_active').eq('auth_user_id',user.id).maybeSingle();
 if(error){panel.classList.add('hidden');return}
 if(!partner||!partner.is_active){panel.classList.add('hidden');return}
 panel.classList.remove('hidden');
 const box=$('#partnerDeliveryList');
 const [mine,mineSettlements]=await Promise.all([supabase.from('delivery_partner_earnings').select('net_amount,status,created_at').eq('delivery_partner_id',partner.id).order('created_at',{ascending:false}),supabase.from('delivery_partner_settlements').select('amount,status,payout_reference,requested_at').eq('delivery_partner_id',partner.id).order('requested_at',{ascending:false})]);
 $('#partnerEarningsList').innerHTML=(mine.data||[]).map(x=>'<article class="admin-row">'+esc(x.net_amount)+' · '+esc(x.status)+'<br><span class="muted">'+new Date(x.created_at).toLocaleDateString('en-NG')+'</span></article>').join('')||'<p class="muted">No earnings recorded yet.</p>';
 $('#partnerSettlementHistory').innerHTML=(mineSettlements.data||[]).map(x=>'<article class="admin-row">Settlement · '+esc(x.amount)+' · '+esc(x.status)+(x.payout_reference?' · '+esc(x.payout_reference):'')+'</article>').join('');

 const {data:shipments,error:shipmentError}=await supabase.from('order_shipments').select('id,order_id,tracking_reference,status,tracking_url,dispatch_notes,created_at,orders(order_number,customer_name,phone,delivery_address,delivery_city,delivery_region,payment_status,delivery_status)').eq('delivery_partner_id',partner.id).order('created_at',{ascending:false});
 if(shipmentError){box.textContent='Could not load deliveries: '+shipmentError.message;return}
 const rows=shipments||[];
 const ids=rows.map(x=>x.id);let events=[];
 if(ids.length){const {data}=await supabase.from('order_shipment_events').select('shipment_id,status,description,location,occurred_at').in('shipment_id',ids).order('occurred_at',{ascending:false});events=data||[]}
 const labels={assigned:'Assigned',accepted:'Accepted',picked_up:'Picked up',in_transit:'In transit',out_for_delivery:'Out for delivery',delivered:'Delivered',delivery_failed:'Delivery failed',returned:'Returned',cancelled:'Cancelled',awaiting_dispatch:'Awaiting dispatch'};
 box.innerHTML=rows.map(sh=>{
  const o=sh.orders||{},closed=['delivered','returned','cancelled'].includes(sh.status);
  const history=events.filter(ev=>ev.shipment_id===sh.id);
  return '<article class="admin-row"><b>'+esc(o.order_number||'Order')+'</b> · '+esc(o.customer_name||'Customer')+'<br><span class="muted">'+esc([o.delivery_address,o.delivery_city,o.delivery_region].filter(Boolean).join(', '))+' · '+esc(o.phone||'')+'</span><br><span class="pill">'+esc(labels[sh.status]||sh.status)+'</span> · '+esc(sh.tracking_reference||'No tracking reference')+(sh.tracking_url?' · <a target="_blank" rel="noopener" href="'+esc(sh.tracking_url)+'">Carrier tracking</a>':'')+
  (history.length?'<div class="muted" style="margin:8px 0">'+history.map(ev=>'<p style="margin:4px 0">'+esc(labels[ev.status]||ev.status)+' · '+esc(ev.description)+' · '+esc(ev.location||'')+' · '+new Date(ev.occurred_at).toLocaleString('en-NG')+'</p>').join('')+'</div>':'')+
  (!closed?'<form class="partnerUpdateForm admin-grid" data-shipment="'+sh.id+'" style="margin-top:10px"><div class="field"><label>Delivery progress</label><select name="status"><option value="picked_up">Picked up</option><option value="in_transit">In transit</option><option value="out_for_delivery">Out for delivery</option><option value="delivered">Delivered</option><option value="delivery_failed">Delivery failed</option></select></div><div class="field"><label>Current location</label><input name="location" maxlength="180" placeholder="Area / town / depot"></div><div class="field wide"><label>Customer update</label><input name="description" required maxlength="500" placeholder="e.g. Parcel collected and on the way"></div><div class="field"><label>Recipient name (delivery only)</label><input name="recipient_name" maxlength="140"></div><div class="field"><label>Customer OTP (delivery only)</label><input name="delivery_otp" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="6-digit code"></div><div class="field wide"><label>Proof-of-delivery photo (JPEG, PNG or WebP; max 5 MB)</label><input name="proof_photo" type="file" accept="image/jpeg,image/png,image/webp"></div><div class="field"><label>Latitude (optional)</label><input name="latitude" type="number" step="any"></div><div class="field"><label>Longitude (optional)</label><input name="longitude" type="number" step="any"></div><div class="field wide"><button class="btn small" type="submit">Publish delivery update</button></div></form>':'<p class="muted">This delivery is closed.</p>')+'</article>';
 }).join('')||'<p class="muted">No deliveries have been assigned to your account yet.</p>';
}
document.addEventListener('submit',async e=>{
 const form=e.target.closest('.partnerUpdateForm');if(!form)return;
 e.preventDefault();if(!user)return;
 const v=Object.fromEntries(new FormData(form).entries()),btn=form.querySelector('button[type=submit]');btn.disabled=true;
 try{let proofPath=null;if(v.status==='delivered'){const file=form.querySelector('[name=proof_photo]').files[0];if(!file)throw new Error('Choose a proof photo before confirming delivery.');if(file.size>5242880)throw new Error('Photo must be 5 MB or smaller.');if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Use a JPEG, PNG or WebP photo.');const {data:partner,error:partnerError}=await supabase.from('delivery_partners').select('id').eq('auth_user_id',user.id).maybeSingle();if(partnerError||!partner)throw new Error('Delivery partner account could not be verified.');const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';proofPath=partner.id+'/'+form.dataset.shipment+'/'+Date.now()+'.'+ext;const {error:uploadError}=await supabase.storage.from('delivery-proofs').upload(proofPath,file,{contentType:file.type,upsert:false});if(uploadError)throw uploadError;}const {data,error}=await supabase.rpc('partner_update_shipment_status',{p_shipment_id:form.dataset.shipment,p_status:v.status,p_description:v.description,p_location:v.location||null,p_delivery_otp:v.delivery_otp||null,p_recipient_name:v.recipient_name||null,p_proof_photo_url:proofPath,p_latitude:v.latitude?Number(v.latitude):null,p_longitude:v.longitude?Number(v.longitude):null});if(error)throw error;if(data===false)throw new Error('Incorrect delivery code. The attempt has been recorded; check the code with the customer.');toast('Customer delivery tracking updated.');await loadDeliveryPartnerPortal();await loadCustomerOrders()}catch(err){toast('Delivery update failed: '+err.message)}finally{btn.disabled=false}
});
document.addEventListener('click',async e=>{const b=e.target.closest('.customerDeliveryOtp');if(!b)return;if(!user)return;b.disabled=true;try{const {data,error}=await supabase.rpc('customer_issue_delivery_otp',{p_shipment_id:b.dataset.shipment});if(error)throw error;const wrap=document.createElement('span');wrap.className='pill';wrap.textContent='Your delivery code: '+data;b.after(wrap);b.textContent='Generate a new code';toast('Delivery code generated. Keep it private until handover.')}catch(err){toast('Could not generate code: '+err.message)}finally{b.disabled=false}});
async function loadCustomerOrders(){
 if(!user)return;
 const box=$('#customerOrders');
 box.innerHTML='<p class="muted">Loading your orders and delivery tracking…</p>';
 const {data,error}=await supabase.from('orders')
  .select('id,order_number,total,currency,status,payment_status,delivery_status,tracking_reference,estimated_delivery_date,fulfilment_method,created_at')
  .eq('user_id',user.id).order('created_at',{ascending:false}).limit(20);
 if(error){
  box.innerHTML='<p class="muted">Your order history could not be refreshed. Please try again.</p><button type="button" class="btn small" id="refreshCustomerOrders">Try again</button>';
  return;
 }
 if(!data?.length){
  box.innerHTML='<p class="muted">No orders found on this account yet.</p>';
  return;
 }
 const ids=data.map(o=>o.id);
 const [eventsResult,shipmentsResult]=await Promise.all([
  supabase.from('order_fulfilment_events').select('order_id,status,description,location,tracking_reference,occurred_at').in('order_id',ids).order('occurred_at',{ascending:false}),
  supabase.from('order_shipments').select('id,order_id,tracking_reference,tracking_url,status,dispatched_at,delivered_at,created_at,delivery_partner_id,recipient_name,proof_photo_url,delivery_partners(name,phone)').in('order_id',ids).order('created_at',{ascending:false})
 ]);
 const events=eventsResult.data||[];
 const shipmentRows=shipmentsResult.data||[];
 const shipmentIds=shipmentRows.map(x=>x.id);
 let shipmentEvents=[],shipmentEventsError=null;
 if(shipmentIds.length){
  const result=await supabase.from('order_shipment_events').select('shipment_id,status,description,location,occurred_at').in('shipment_id',shipmentIds).order('occurred_at',{ascending:false});
  shipmentEvents=result.data||[];
  shipmentEventsError=result.error;
 }
 const trackingWarning=eventsResult.error||shipmentsResult.error||shipmentEventsError;
 const labels={awaiting_dispatch:'Awaiting dispatch',assigned:'Delivery assigned',accepted:'Accepted by delivery partner',picked_up:'Picked up',in_transit:'In transit',out_for_delivery:'Out for delivery',delivered:'Delivered',delivery_failed:'Delivery failed',returned:'Returned',cancelled:'Cancelled'};
 const orderHtml=data.map(o=>{
  const history=events.filter(ev=>ev.order_id===o.id);
  const orderShipments=shipmentRows.filter(x=>x.order_id===o.id);
  const shipmentHtml=orderShipments.length?orderShipments.map(sh=>{
   const partner=sh.delivery_partners;
   const shEvents=shipmentEvents.filter(ev=>ev.shipment_id===sh.id);
   return '<section style="margin-top:12px;padding:12px;border:1px solid var(--line);border-radius:12px"><b>Delivery tracking</b>'+
    (['picked_up','in_transit','out_for_delivery'].includes(sh.status)?'<p><button type="button" class="btn small customerDeliveryOtp" data-shipment="'+sh.id+'">Generate delivery confirmation code</button> <span class="muted">Share this code with the delivery partner only at handover.</span></p>':'')+
    (sh.recipient_name?'<p>Received by: '+esc(sh.recipient_name)+'</p>':'')+
    (sh.proof_photo_url?'<p><a href="'+esc(sh.proof_photo_url)+'" target="_blank" rel="noopener">View proof of delivery</a></p>':'')+
    '<p><span class="pill">'+esc(labels[sh.status]||sh.status)+'</span>'+(partner?.name?' · '+esc(partner.name):' · Iyanda delivery')+'</p>'+
    (partner?.phone?'<p>Delivery contact: '+esc(partner.phone)+'</p>':'')+
    (sh.tracking_reference?'<p>Tracking reference: <b>'+esc(sh.tracking_reference)+'</b></p>':'')+
    (sh.tracking_url?'<p><a href="'+esc(sh.tracking_url)+'" target="_blank" rel="noopener noreferrer">Open delivery partner tracking</a></p>':'')+
    (shEvents.length?'<div class="muted" style="font-size:12px">'+shEvents.map(ev=>'<div style="padding:5px 0">• '+new Date(ev.occurred_at).toLocaleString('en-NG')+' — <b>'+esc(labels[ev.status]||ev.status)+'</b>: '+esc(ev.description)+(ev.location?' ('+esc(ev.location)+')':'')+'</div>').join('')+'</div>':(shipmentEventsError?'<span class="muted">Shipment updates could not be loaded. Tap Refresh tracking to try again.</span>':'<span class="muted">Your delivery timeline will appear here as the team updates your shipment.</span>'))+
    '</section>';
  }).join(''):'<section style="margin-top:12px;padding:12px;border:1px solid var(--line);border-radius:12px"><b>Delivery tracking</b><p class="muted">'+(shipmentsResult.error?'Tracking is temporarily unavailable. Tap Refresh tracking to try again.':(o.fulfilment_method||'delivery')==='collection'?'Collection details will appear here when confirmed.':'A delivery partner has not yet been assigned to this order. Tracking will appear here once dispatch is arranged.')+'</p></section>';
  return '<div class="admin-row"><b>'+esc(o.order_number)+'</b><br><span class="muted">'+new Date(o.created_at).toLocaleDateString('en-NG',{dateStyle:'medium'})+'</span><br>'+money(o.total,o.currency||'NGN')+' · '+esc(o.status)+' · Payment: '+(o.payment_status==='paid'?'Confirmed':o.payment_status==='failed'?'Failed — contact Iyanda':o.payment_status==='pending'?'Awaiting confirmation':'Not yet paid')+
   '<p><b>Fulfilment:</b> '+esc((o.fulfilment_method||'delivery')==='collection'?'Collection':'Delivery')+' · '+esc((o.delivery_status||'pending_confirmation').replaceAll('_',' '))+(o.tracking_reference?' · Tracking: '+esc(o.tracking_reference):'')+(o.estimated_delivery_date?' · Estimated: '+esc(o.estimated_delivery_date):'')+'</p>'+
   shipmentHtml+(history.length?'<div class="muted" style="font-size:12px;margin-top:10px"><b>Order updates</b>'+history.map(ev=>'<div>• '+new Date(ev.occurred_at).toLocaleString('en-NG')+' — '+esc(ev.description)+(ev.location?' ('+esc(ev.location)+')':'')+'</div>').join('')+'</div>':'')+
   '</div>';
 }).join('');
 box.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px"><b>Recent orders &amp; delivery tracking</b><button type="button" class="btn small light" id="refreshCustomerOrders">↻ Refresh tracking</button></div>'+
  (trackingWarning?'<p class="muted" role="status">Some tracking details could not be loaded. Your order records are still shown; refresh to try again.</p>':'')+orderHtml;
 const orderSelect=$('#orderIssueOrder');
 if(orderSelect)orderSelect.innerHTML='<option value="">Choose an order</option>'+data.map(o=>'<option value="'+o.id+'">'+esc(o.order_number)+' · '+esc(o.status)+'</option>').join('');
 await loadCustomerOrderIssues();
}
document.addEventListener('click',e=>{if(e.target.closest('#refreshCustomerOrders'))loadCustomerOrders()});
async function loadCustomerOrderIssues(){if(!user)return;const box=$('#customerOrderIssues');const {data,error}=await supabase.from('order_issues').select('id,order_id,issue_type,description,status,resolution,created_at,orders(order_number)').eq('user_id',user.id).order('created_at',{ascending:false}).limit(50);if(error){box.textContent='Issue history is temporarily unavailable.';return}box.innerHTML=(data||[]).map(i=>'<article class="admin-row"><b>'+esc(i.orders?.order_number||'Order issue')+'</b> · '+esc(i.issue_type.replaceAll('_',' '))+'<br><span class="pill">'+esc(i.status.replaceAll('_',' '))+'</span><p>'+esc(i.description)+'</p>'+(i.resolution?'<p><b>Team response:</b> '+esc(i.resolution)+'</p>':'')+'<small class="muted">'+new Date(i.created_at).toLocaleString('en-NG')+'</small></article>').join('')||'<p class="muted">No order issues submitted.</p>'}
async function copyText(value){try{await navigator.clipboard.writeText(value);toast('Link copied. Share it with your community.')}catch{const field=document.createElement('textarea');field.value=value;document.body.appendChild(field);field.select();document.execCommand('copy');field.remove();toast('Link copied.')}}
async function loadMarketplaceReferral(){if(!user)return;const {data:code,error}=await supabase.rpc('get_my_marketplace_referral_code');if(error){$('#myReferralLink').value='Invitation link temporarily unavailable';return}const link='https://iyanda-unified.vercel.app/?ref='+encodeURIComponent(code)+'&src=direct_invite';$('#myReferralLink').value=link;const pending=localStorage.getItem('iyanda_pending_ref');if(pending){const source=localStorage.getItem('iyanda_pending_ref_source')||'share_link';const {data:claim,error:claimError}=await supabase.rpc('claim_marketplace_referral',{p_code:pending,p_source:source});if(!claimError&&claim?.status!=='invalid'){localStorage.removeItem('iyanda_pending_ref');localStorage.removeItem('iyanda_pending_ref_source')}}const {data:stats,error:statsError}=await supabase.rpc('get_my_marketplace_referral_stats');if(statsError){$('#referralSummary').textContent='Invitation link ready. Referral statistics are temporarily unavailable.';return}$('#referralSummary').textContent=(stats.signups||0)+' sign-ups · '+(stats.direct_invites||0)+' direct invitations · '+(stats.storefront_shares||0)+' storefront shares · '+(stats.product_shares||0)+' product shares · '+(stats.qualified_purchases||0)+' verified completed purchases. You and the referred customer each earn 500 points after a qualifying completed order.'}
async function loadCustomerDashboardSummary(){
 const box=$('#customerDashboardSummary');if(!box)return;
 if(!user){box.innerHTML='<p class="muted">Sign in to view your account overview.</p>';return}
 box.innerHTML='<div class="iyanda-dashboard-stat"><span>Orders</span><b>Loading…</b></div>';
 const [{data:orders,error:orderError},{data:rewards,error:rewardError}]=await Promise.all([
  supabase.from('orders').select('status,payment_status,delivery_status').eq('user_id',user.id),
  supabase.from('reward_transactions').select('points').eq('user_id',user.id)
 ]);
 if(orderError){box.innerHTML='<p class="muted">Your order summary is temporarily unavailable. Your full order history remains below.</p>';return}
 const rows=orders||[];
 const completed=rows.filter(o=>['delivered','collected'].includes(String(o.delivery_status||'').toLowerCase())||['delivered','collected'].includes(String(o.status||'').toLowerCase())).length;
 const cancelled=rows.filter(o=>['cancelled','refunded'].includes(String(o.status||'').toLowerCase())).length;
 const active=Math.max(0,rows.length-completed-cancelled);
 const points=rewardError?null:(rewards||[]).reduce((sum,item)=>sum+(Number(item.points)||0),0);
 const stats=[['Total orders',rows.length],['In progress',active],['Completed',completed],['Iyanda Rewards',points===null?'Unavailable':points.toLocaleString('en-NG')+' pts']];
 box.innerHTML=stats.map(([label,value])=>'<div class="iyanda-dashboard-stat"><span>'+esc(label)+'</span><b>'+esc(value)+'</b></div>').join('');
}
async function syncUser(u,s){
 user=u;session=s;
 const adminLink=document.getElementById('adminMenuLink');if(adminLink)adminLink.classList.toggle('hidden',!isAdmin());
 setTimeout(()=>{loadDailyTasks();workspaceLoad();creativeLoad();savedWorkLoad()},0);
 if(user){await loadMarketplaceReferral();await loadDeliveryPartnerPortal();await loadGlobalTradeMine();await loadGlobalTradeQuotes();}
 $('#accountBtn').textContent=user?'My account':'Sign in';
 $('#signedInAccount').classList.toggle('hidden',!user);
 $('#authForm').classList.toggle('hidden',!!user);
 $('#authSwitchRow').classList.toggle('hidden',!!user);
 $('#signedInEmail').textContent=user?.email||'';
 $('#authTitle').textContent=user?'My Account':'Sign in';
 $('#aiStatus').textContent=user?'Signed in · private chat':'Sign in to start a private conversation';
 if(user){
  const fallbackName=user.user_metadata?.full_name||user.email?.split('@')[0]||'';const {data:profile}=await supabase.from('profiles').upsert({user_id:user.id,display_name:fallbackName,phone:user.user_metadata?.phone||null},{onConflict:'user_id'}).select('display_name,phone,country_code,country_name,region,city,postal_code,preferred_currency,timezone,locale').single();
  const messengerName=profile?.display_name||fallbackName||'Iyanda One member';const {error:messengerProfileError}=await supabase.from('messenger_profiles').upsert({user_id:user.id,display_name:messengerName,discoverable:true},{onConflict:'user_id',ignoreDuplicates:true});if(messengerProfileError)console.warn('Messenger profile setup:',messengerProfileError.message);$('#profileName').value=profile?.display_name||fallbackName;$('#profilePhone').value=profile?.phone||user.user_metadata?.phone||'';$('#profileCountry').value=profile?.country_code||'NG';$('#profileRegion').value=profile?.region||'';$('#profileCity').value=profile?.city||'';$('#profilePostal').value=profile?.postal_code||'';$('#profileCurrency').value=profile?.preferred_currency||'NGN';$('#profileTimezone').value=profile?.timezone||'Africa/Lagos';$('#accountVerification').textContent=user.email_confirmed_at?'Email verified':'Email verification pending — check your inbox for the verification link.';$('#accountBtn').textContent=user.email?.split('@')[0]||'Account';await loadCustomerAddresses();await loadCustomerOrders();await loadCustomerDashboardSummary();await loadCustomerSupportHistory();await loadMarketplaceAlerts();await loadSellerApplication();await loadRetentionPreference();if(isAdmin())await loadPromoAdmin();
  if(isAdmin()){$('#admin').classList.add('show');renderAdmin();loadFarmOperations();loadDeliveryZonesAdmin();loadDispatchAdmin();loadStage4Logistics();loadDeliveryPartnerApplicationsAdmin();loadDeliveryPartnersAdmin();loadGlobalTradeAdmin();loadGlobalTradeQuoteAdmin();loadGlobalTradeShippingAdmin()}
  const {data:rewards}=await supabase.from('reward_transactions').select('points').eq('user_id',user.id);
  const points=(rewards||[]).reduce((s,r)=>s+r.points,0);availableRewardPoints=points;$('#redeemRewardHint').textContent='Available: '+points.toLocaleString('en-NG')+' points (₦'+points.toLocaleString('en-NG')+'). Minimum redemption: 500 points.';$('#pointsSummary').textContent='Your Iyanda Rewards balance: '+points.toLocaleString('en-NG')+' points (₦'+points.toLocaleString('en-NG')+' value). Minimum redemption: 500 points (₦500).';$('#loyaltyPointsDisplay').textContent=points.toLocaleString('en-NG')+' points · ₦'+points.toLocaleString('en-NG')+' available on eligible NGN orders';
 }else{availableRewardPoints=0;$('#redeemRewardPoints').value='0';$('#redeemRewardHint').textContent='Sign in to check your available points. Minimum redemption is 500 points (₦500).';$('#admin').classList.remove('show');$('#pointsSummary').textContent='Sign in to save your scores and view your reward balance.';conversationId=null}
}


async function loadGlobalTradeQuotes(){
 const box=$('#globalTradeQuotesMine');if(!box)return;if(!user){box.textContent='Sign in to view quotations.';return}
 const {data,error}=await supabase.from('global_trade_quotes').select('*').eq('user_id',user.id).order('created_at',{ascending:false});
 if(error){box.textContent=error.message;return}
 box.innerHTML=data.length?data.map(q=>'<article class="admin-row"><b>'+esc(q.reference)+' · '+esc(q.description)+'</b><p>'+esc(q.currency)+' '+Number(q.amount).toLocaleString()+' · '+esc(q.status)+' · Valid until '+esc(q.valid_until||'not specified')+'</p>'+(q.status==='issued'||q.status==='accepted'||q.status==='payment_pending'?'<button type="button" class="btn small global-trade-pay" data-id="'+esc(q.id)+'">Pay securely with Paystack</button>':'')+'</article>').join(''):'No quotations issued yet.';
}
async function loadGlobalTradeQuoteAdmin(){
 if(!isAdmin())return;
 const [iq,qs]=await Promise.all([supabase.from('global_trade_inquiries').select('id,reference,company_name,commodity,user_id').order('created_at',{ascending:false}),supabase.from('global_trade_quotes').select('*,global_trade_inquiries(reference,company_name)').order('created_at',{ascending:false})]);
 const sel=$('#globalTradeQuoteInquiry');if(sel)sel.innerHTML='<option value="">Choose enquiry</option>'+(iq.data||[]).map(x=>'<option value="'+esc(x.id)+'" data-user="'+esc(x.user_id)+'">'+esc(x.reference)+' · '+esc(x.company_name)+' · '+esc(x.commodity)+'</option>').join('');
 $('#globalTradeQuotesAdmin').innerHTML=qs.error?qs.error.message:(qs.data||[]).map(q=>'<article class="admin-row"><b>'+esc(q.reference)+' · '+esc(q.global_trade_inquiries?.company_name||'Customer')+'</b><p>'+esc(q.currency)+' '+Number(q.amount).toLocaleString()+' · '+esc(q.status)+' · '+esc(q.description)+'</p></article>').join('')||'No quotes created yet.';
}
async function loadGlobalTradeShippingAdmin(){
 if(!isAdmin())return;
 const [p,cx,sx]=await Promise.all([
  supabase.from('global_trade_shipping_partners').select('*').order('created_at',{ascending:false}),
  supabase.from('global_trade_shipping_contracts').select('*,global_trade_shipping_partners(legal_name)').order('created_at',{ascending:false}),
  supabase.from('global_trade_shipments').select('*').order('created_at',{ascending:false}).limit(100)
 ]);
 const sel=$('#globalTradeContractPartner');
 if(p.error)$('#globalTradePartnersAdmin').textContent=p.error.message;else{
  if(sel)sel.innerHTML='<option value="">Choose partner</option>'+(p.data||[]).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.legal_name)+' · '+esc(x.verification_status)+'</option>').join('');
  $('#globalTradePartnersAdmin').innerHTML=(p.data||[]).map(x=>'<article class="admin-row"><b>'+esc(x.legal_name)+'</b><p>'+esc(x.country)+' · '+esc(x.services.join(', '))+' · '+esc(x.contact_email||'')+' · '+esc(x.verification_status)+'</p></article>').join('')||'No shipping partners registered.';
 }
 $('#globalTradeContractsAdmin').innerHTML=cx.error?cx.error.message:(cx.data||[]).map(x=>'<article class="admin-row"><b>'+esc(x.reference)+' · '+esc(x.contract_title)+'</b><p>'+esc(x.global_trade_shipping_partners?.legal_name||'Partner')+' · '+esc(x.status)+' · '+esc(x.origin_country)+' → '+esc(x.destination_countries.join(', '))+'</p><p>'+esc(x.service_scope)+'</p><p>Signatures: Iyanda '+(x.signed_by_iyanda?'✓':'pending')+' · Partner '+(x.signed_by_partner?'✓':'pending')+'</p></article>').join('')||'No contracts registered.';
 $('#globalTradeShipmentsAdmin').innerHTML=sx.error?sx.error.message:(sx.data||[]).map(x=>'<article class="admin-row"><b>'+esc(x.carrier_reference||x.id)+'</b><p>'+esc(x.shipment_status)+' · B/L '+esc(x.bill_of_lading_reference||'pending')+' · Customs '+esc(x.customs_reference||'pending')+'</p></article>').join('')||'No international shipments registered.';
}

async function loadGlobalTradeMine(){
 const box=$('#globalTradeMine'); if(!box)return;
 if(!user){box.textContent='Sign in to view your enquiries.';return}
 const {data,error}=await supabase.from('global_trade_inquiries').select('*').eq('user_id',user.id).order('created_at',{ascending:false});
 if(error){box.textContent='Could not load enquiries: '+error.message;return}
 box.innerHTML=data.length?data.map(x=>'<article class="admin-row"><b>'+esc(x.reference)+' · '+esc(x.commodity)+'</b><div class="daily-meta"><span>'+esc(x.status.replaceAll('_',' '))+'</span><span>'+esc(x.destination_country)+'</span><span>'+new Date(x.created_at).toLocaleString()+'</span></div><p>'+esc(x.admin_response||'Your enquiry is awaiting review.')+'</p></article>').join(''):'No trade enquiries yet.';
}
async function loadGlobalTradeAdmin(){
 const box=$('#globalTradeAdmin');if(!box||!isAdmin())return;
 const {data,error}=await supabase.from('global_trade_inquiries').select('*').order('created_at',{ascending:false}).limit(100);
 if(error){box.textContent='Could not load enquiries: '+error.message;return}
 box.innerHTML=data.length?data.map(x=>'<article class="admin-row" style="margin-bottom:10px"><b>'+esc(x.reference)+' · '+esc(x.company_name)+'</b><div class="daily-meta"><span>'+esc(x.inquiry_type.replaceAll('_',' '))+'</span><span>'+esc(x.country)+' → '+esc(x.destination_country)+'</span><span>'+new Date(x.created_at).toLocaleString()+'</span></div><p><b>'+esc(x.contact_name)+' · '+esc(x.email)+' · '+esc(x.phone||'No phone')+'</b></p><p>'+esc(x.commodity)+' · '+esc(x.quantity||'Quantity not stated')+' · '+esc(x.preferred_currency)+' · '+esc(x.incoterm||'Incoterm not stated')+'</p><p>'+esc(x.logistics_notes||'No additional notes')+'</p><form class="global-trade-admin-form" data-id="'+esc(x.id)+'"><div class="field"><label>Enquiry status</label><select name="status"><option value="new" '+(x.status==='new'?'selected':'')+'>New</option><option value="under_review" '+(x.status==='under_review'?'selected':'')+'>Under review</option><option value="information_requested" '+(x.status==='information_requested'?'selected':'')+'>Information requested</option><option value="quote_preparation" '+(x.status==='quote_preparation'?'selected':'')+'>Quote preparation</option><option value="closed" '+(x.status==='closed'?'selected':'')+'>Closed</option></select></div><div class="field"><label>Response to customer</label><textarea name="admin_response" maxlength="4000">'+esc(x.admin_response||'')+'</textarea></div><button class="btn small" type="submit">Save update</button></form></article>').join(''):'No global trade enquiries received yet.';
}
$('#globalTradeForm')?.addEventListener('submit',async e=>{
 e.preventDefault();if(!user||!session){toast('Please sign in first.');openAuth();return}
 const form=e.currentTarget,btn=$('#globalTradeSubmit'),feedback=$('#globalTradeFeedback');btn.disabled=true;feedback.textContent='Submitting securely…';
 const v=Object.fromEntries(new FormData(form).entries());v.user_id=user.id;
 const {data,error}=await supabase.from('global_trade_inquiries').insert(v).select('reference').single();
 if(error){feedback.textContent='Submission failed: '+error.message;toast('Trade enquiry was not submitted.')}
 else{feedback.textContent='Submitted successfully. Your reference: '+data.reference;form.reset();await loadGlobalTradeMine();await loadGlobalTradeQuotes();toast('Global trade enquiry submitted.')}
 btn.disabled=false;
});
$('#globalTradeAdmin')?.addEventListener('submit',async e=>{
 const form=e.target.closest('.global-trade-admin-form');if(!form)return;e.preventDefault();
 const btn=form.querySelector('button');btn.disabled=true;
 const v=Object.fromEntries(new FormData(form).entries());const {error}=await supabase.from('global_trade_inquiries').update(v).eq('id',form.dataset.id);
 if(error)toast('Update failed: '+error.message);else{toast('Trade enquiry updated.');await loadGlobalTradeAdmin();await loadGlobalTradeMine()}
 btn.disabled=false;
});


$('#globalTradeQuoteForm')?.addEventListener('submit',async e=>{
 e.preventDefault();if(!isAdmin())return;const f=e.currentTarget,fd=new FormData(f),v=Object.fromEntries(fd.entries()),opt=$('#globalTradeQuoteInquiry')?.selectedOptions?.[0];v.user_id=opt?.dataset.user;if(!v.user_id){toast('Choose a valid customer enquiry.');return}if(v.valid_until)v.valid_until=new Date(v.valid_until).toISOString();else v.valid_until=null;v.amount=Number(v.amount);
 const {error}=await supabase.from('global_trade_quotes').insert(v);if(error)toast('Could not save quote: '+error.message);else{toast('Trade quote saved.');f.reset();await loadGlobalTradeQuoteAdmin()}
});
$('#globalTradeQuotesMine')?.addEventListener('click',async e=>{
 const b=e.target.closest('.global-trade-pay');if(!b)return;b.disabled=true;
 const {data,error}=await supabase.functions.invoke('global-trade-payment',{body:{action:'initialize',quote_id:b.dataset.id}});
 if(error||!data?.authorization_url){toast(data?.error||error?.message||'Unable to start payment');b.disabled=false;return}
 location.href=data.authorization_url;
});
$('#globalTradePartnerForm')?.addEventListener('submit',async e=>{
 e.preventDefault();if(!isAdmin())return;const f=e.currentTarget,v=Object.fromEntries(new FormData(f).entries());v.services=String(v.services||'').split(',').map(x=>x.trim()).filter(Boolean);
 const {error}=await supabase.from('global_trade_shipping_partners').insert(v);if(error)toast(error.message);else{toast('Shipping partner saved');f.reset();await loadGlobalTradeShippingAdmin()}
});
$('#globalTradeContractForm')?.addEventListener('submit',async e=>{
 e.preventDefault();if(!isAdmin())return;const f=e.currentTarget,fd=new FormData(f),v=Object.fromEntries(fd.entries());delete v.contract_pdf;v.destination_countries=String(v.destination_countries||'').split(',').map(x=>x.trim()).filter(Boolean);v.incoterms=String(v.incoterms||'').split(',').map(x=>x.trim()).filter(Boolean);v.signed_by_iyanda=fd.has('signed_by_iyanda');v.signed_by_partner=fd.has('signed_by_partner');
 if(v.status==='active'&&!(v.signed_by_iyanda&&v.signed_by_partner)){toast('Both parties must sign before activating a contract.');return}
 const file=$('#globalTradeContractPdf')?.files?.[0];if(file){if(file.type!=='application/pdf'||file.size>15728640){toast('Choose a PDF no larger than the allowed file size.');return}const path='contracts/'+crypto.randomUUID()+'.pdf';const up=await supabase.storage.from('global-trade-contracts').upload(path,file,{contentType:'application/pdf',upsert:false});if(up.error){toast('Contract upload failed: '+up.error.message);return}v.document_path=path}
 Object.keys(v).forEach(k=>{if(v[k]==='')v[k]=null});
 const {error}=await supabase.from('global_trade_shipping_contracts').insert(v);if(error)toast(error.message);else{toast('Shipping contract saved');f.reset();await loadGlobalTradeShippingAdmin()}
});

supabase.auth.onAuthStateChange((_event,s)=>{setTimeout(()=>syncUser(s?.user??null,s),0)});
async function init(){ $('#year').textContent=new Date().getFullYear();saveCart();await loadProducts();await loadNationalCoverage();const {data}=await supabase.auth.getSession();await syncUser(data.session?.user??null,data.session);const params=new URLSearchParams(location.search),paymentReference=params.get('reference')||params.get('trxref');if(paymentReference){if(!data.session?.access_token){toast('Sign in again to confirm your payment status. Your payment reference has been kept so you can retry verification.');return}try{const verified=await fetch(SUPABASE_URL+'/functions/v1/iyanda-payment',{method:'POST',headers:{'Content-Type':'application/json',apikey:SUPABASE_KEY,Authorization:'Bearer '+data.session.access_token},body:JSON.stringify({action:'verify',reference:paymentReference})});const status=await verified.json();if(!verified.ok)throw new Error(status.error||'Payment verification failed');if(status.success){history.replaceState({},'',location.pathname+location.hash);toast('Paystack payment confirmed. Your Iyanda order is paid.');alert('Payment successful. Paystack has verified your transaction and your order is now marked as paid.');await loadCustomerOrders()}else{toast('Payment is not yet confirmed. Please check your order status.');alert('Paystack has not confirmed this payment yet. Do not pay again until you check your order status or contact Iyanda. Your payment reference remains available for another verification attempt.')}}catch(err){toast(err.message||'Could not verify payment. Your reference has been kept so you can retry.')}}}
$('#accountBtn').addEventListener('click',()=>openAuth());
$('#prefillIyandaAnchorSeller').addEventListener('click',()=>{const values={sellerBusinessName:'Iyanda Farm Foods & Feed Ltd',sellerContactName:'Solomon Ayobami',sellerPhone:'07043071733',sellerCategory:'Agriculture and farm produce',sellerCountry:'NG',sellerRegion:'Oyo State',sellerCity:'Ibadan',sellerDescription:'Quality agricultural products, food solutions and animal feed for a better tomorrow'};for(const [id,value] of Object.entries(values)){const field=document.getElementById(id);if(field)field.value=value}const accept=$('#sellerCommissionAccept');if(accept)accept.checked=false;toast('Business details filled. Please review them, sign in and personally accept the 10% commission terms before submitting.');});
$('#sellerApplicationForm').addEventListener('submit',async e=>{e.preventDefault();if(!user){openAuth();return}const form=e.currentTarget,btn=$('#sellerApplyBtn'),f=new FormData(form),country=String(f.get('country_code')||'NG');if(country==='OTHER'){toast('Please contact support to apply from this country.');return}const payload={user_id:user.id,business_name:String(f.get('business_name')||'').trim(),contact_name:String(f.get('contact_name')||'').trim(),email:user.email||null,phone:String(f.get('phone')||'').trim(),country_code:country,country_name:({NG:'Nigeria',GH:'Ghana',KE:'Kenya',ZA:'South Africa',GB:'United Kingdom',US:'United States'})[country],region:String(f.get('region')||'').trim()||null,city:String(f.get('city')||'').trim(),business_category:String(f.get('business_category')||''),business_description:String(f.get('business_description')||'').trim(),registration_number:String(f.get('registration_number')||'').trim()||null,website_url:String(f.get('website_url')||'').trim()||null,commission_terms_accepted_at:f.get('commission_terms_accepted')==='on'?new Date().toISOString():null};if(!payload.commission_terms_accepted_at){toast('Please accept the 10% seller commission terms before applying.');return}btn.disabled=true;btn.textContent='Submitting…';try{const {error}=await supabase.from('seller_applications').insert(payload);if(error)throw error;form.reset();$('#sellerCountry').value='NG';toast('Seller application submitted for review.');await loadSellerApplication();}catch(err){toast('Application not submitted: '+(err.message||'Please try again.'))}finally{btn.disabled=false;btn.textContent='Submit seller application'}});
$('#sellerProductForm').addEventListener('submit',async e=>{e.preventDefault();if(!user)return;const portal=$("#sellerStorePortal"),storeId=portal.dataset.storeId;if(!storeId){toast("An approved seller account is required.");return}const form=e.currentTarget,f=new FormData(form),name=String(f.get("name")||"").trim(),currency=String(f.get("currency")||"NGN").trim().toUpperCase(),priceRaw=String(f.get("price")||"").trim(),stock=Number(f.get("stock_quantity"));if(!/^[A-Z]{3}$/.test(currency)||!Number.isInteger(stock)||stock<0||(priceRaw!==""&&(!Number.isFinite(Number(priceRaw))||Number(priceRaw)<0))){toast("Check price, currency and stock values.");return}const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"-"+crypto.randomUUID().slice(0,8);const payload={seller_id:storeId,name,slug,category:String(f.get("category")||"").trim(),description:String(f.get("description")||"").trim()||null,price:priceRaw===""?null:Number(priceRaw),currency,stock_quantity:stock,image_url:String(f.get("image_url")||"").trim()||null,is_active:true};const btn=$("#sellerProductSave");btn.disabled=true;try{const {error}=await supabase.from("products").insert(payload);if(error)throw error;form.reset();$("#sellerProductCurrency").value="NGN";$("#sellerProductStock").value="0";toast("Product listing published.");await loadSellerStore();await loadProducts()}catch(err){toast("Listing not saved: "+(err.message||"Please try again."))}finally{btn.disabled=false}});
$('#sellerOrdersRefresh').addEventListener('click',loadSellerOrderQueue);
$('#sellerOrderQueue').addEventListener('change',async e=>{const id=e.target.dataset.sellerOrderStatus;if(!id||!user)return;const value=e.target.value;e.target.disabled=true;try{const {error}=await supabase.rpc('update_marketplace_order_status',{p_order_id:id,p_status:value});if(error)throw error;toast('Order status updated.');await loadSellerOrderQueue()}catch(err){toast('Order status was not updated: '+err.message);await loadSellerOrderQueue()}finally{e.target.disabled=false}});
$('#sellerOwnProducts').addEventListener('click',async e=>{const stockBtn=e.target.closest('[data-seller-stock]'),toggle=e.target.closest('[data-seller-toggle]');if(!user||(!stockBtn&&!toggle))return;const id=(stockBtn||toggle).dataset.sellerStock||(toggle&&toggle.dataset.sellerToggle);const {data:store}=await supabase.from("seller_profiles").select("id").eq("user_id",user.id).eq("status","approved").maybeSingle();if(!store)return;let patch;if(stockBtn){const current=stockBtn.closest(".admin-row").textContent.match(/Stock:\s*(\d+)/);const value=prompt("Enter the new available stock quantity:",current?current[1]:"0");if(value===null)return;if(!/^\d+$/.test(value)){toast("Enter a whole non-negative stock quantity.");return}patch={stock_quantity:Number(value)}}else patch={is_active:toggle.dataset.active==="true"};const {error}=await supabase.from("products").update(patch).eq("id",id).eq("seller_id",store.id);if(error){toast("Listing update failed: "+error.message);return}toast("Your listing was updated.");await loadSellerStore();await loadProducts()});
$('#orderIssuesAdmin').addEventListener('click',async e=>{const b=e.target.closest('[data-issue-save]');if(!b||!isAdmin())return;const id=b.dataset.issueSave,status=$('[data-issue-status="'+id+'"]').value,resolution=$('[data-issue-resolution="'+id+'"]').value.trim();b.disabled=true;try{const {error}=await supabase.from('order_issues').update({status,resolution:resolution||null,reviewed_by:user.id,reviewed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',id);if(error)throw error;toast('Order issue review saved.');await loadOrderIssuesAdmin()}catch(err){toast('Review not saved: '+err.message)}finally{b.disabled=false}});
$('#sellerApplicationsAdmin').addEventListener('click',async e=>{const b=e.target.closest('[data-seller-review]');if(!b||!isAdmin())return;const decision=b.dataset.sellerReview;if(decision==='rejected'&&!confirm('Reject this seller application?'))return;b.disabled=true;try{const {data,error}=await supabase.rpc('review_seller_application',{p_application_id:b.dataset.application,p_decision:decision});if(error)throw error;toast(decision==='approved'?'Seller approved and storefront activated.':'Application updated: '+decision.replaceAll('_',' '));await loadSellerApplicationsAdmin()}catch(err){toast('Review failed: '+(err.message||'Please try again.'));b.disabled=false}});
$('#profileForm').addEventListener('submit',async e=>{e.preventDefault();if(!user)return;const btn=$('#profileSave'),f=new FormData(e.currentTarget),display_name=String(f.get('display_name')||'').trim(),phone=String(f.get('phone')||'').trim(),country_code=String(f.get('country_code')||'NG'),country_name=$('#profileCountry').selectedOptions[0]?.textContent||'Nigeria',region=String(f.get('region')||'').trim(),city=String(f.get('city')||'').trim(),postal_code=String(f.get('postal_code')||'').trim(),preferred_currency=String(f.get('preferred_currency')||'NGN'),timezone=String(f.get('timezone')||'UTC').trim();if(!display_name){toast('Please enter your name.');return}if(!/^[A-Z]{2}$/.test(country_code)||!/^[A-Z]{3}$/.test(preferred_currency)){toast('Please choose a valid country and currency.');return}btn.disabled=true;btn.textContent='Saving…';try{const {error}=await supabase.from('profiles').upsert({user_id:user.id,display_name,phone:phone||null,country_code,country_name,region:region||null,city:city||null,postal_code:postal_code||null,preferred_currency,timezone,locale:'en'},{onConflict:'user_id'});if(error)throw error;toast('Your global profile has been updated.')}catch(err){toast('Profile could not be saved: '+(err.message||'Please try again.'))}finally{btn.disabled=false;btn.textContent='Save profile'}});
$('#passwordResetBtn').addEventListener('click',async()=>{if(!user?.email)return;const btn=$('#passwordResetBtn');btn.disabled=true;btn.textContent='Sending reset email…';try{const {error}=await supabase.auth.resetPasswordForEmail(user.email,{redirectTo:'https://iyanda-unified.vercel.app/'});if(error)throw error;toast('Password reset link sent to '+user.email)}catch(err){toast('Could not send reset email: '+(err.message||'Please try again.'))}finally{btn.disabled=false;btn.textContent='Send password reset email'}});
$('#signOutBtn').addEventListener('click',async()=>{const button=$('#signOutBtn');button.disabled=true;button.textContent='Signing out…';try{const {error}=await supabase.auth.signOut();if(error)throw error;modal('authModal',false);toast('You have been signed out.')}catch(error){toast('Could not sign out: '+(error.message||'Please try again.'))}finally{button.disabled=false;button.textContent='Sign Out'}});
$('#authSwitch').addEventListener('click',()=>setAuthMode(authMode==='signin'?'signup':'signin'));
$('#authForm').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.currentTarget),email=f.get('email'),password=f.get('password');$('#authSubmit').disabled=true;try{if(authMode==='signin'){const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;modal('authModal',false);toast('Welcome back.')}else{const {error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:'https://iyanda-unified.vercel.app/'}});if(error)throw error;$('#authNotice').textContent='Account request received. Check your email for the verification link before signing in.';toast('Check your email to verify your account.')}}catch(err){$('#authNotice').textContent=err.message||'Authentication failed.'}finally{$('#authSubmit').disabled=false}});
$('#authPasswordResetBtn').addEventListener('click',async()=>{const email=String($('#authForm [name=email]').value||'').trim();if(!email||!/^\S+@\S+\.\S+$/.test(email)){ $('#authNotice').textContent='Enter your account email address first, then tap Forgot password.';$('#authForm [name=email]').focus();return }const btn=$('#authPasswordResetBtn');btn.disabled=true;btn.textContent='Sending reset email…';$('#authNotice').textContent='Requesting a password reset for '+email+'…';try{const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:'https://iyanda-unified.vercel.app/'});if(error)throw error;$('#authNotice').textContent='If an account exists for '+email+', Supabase has accepted the reset request. Check Inbox, Spam and Promotions.';toast('Password reset request submitted.')}catch(err){$('#authNotice').textContent='Password reset could not be sent: '+(err.message||'Please try again later.')}finally{btn.disabled=false;btn.textContent='Forgot password? Send reset email'}});
$('#cartBtn').addEventListener('click',()=>{renderCart();modal('cartModal')});

async function loadRetentionPreference(){
 if(!user)return;const {data,error}=await supabase.from('customer_notification_preferences').select('reorder_reminders_enabled').eq('user_id',user.id).maybeSingle();
 const box=$('#reorderReminderOptIn');if(box&&!error)box.checked=!!data?.reorder_reminders_enabled;
}
async function loadPromoAdmin(){
 if(!isAdmin())return;const box=$('#promoAdminList');if(!box)return;
 const {data,error}=await supabase.from('promo_codes').select('id,code,discount_type,discount_value,max_discount,min_subtotal,usage_limit,ends_at,is_active').order('created_at',{ascending:false}).limit(100);
 if(error){box.textContent='Promo codes unavailable: '+error.message;return}
 box.innerHTML=(data||[]).map(p=>'<div class="admin-row"><b>'+esc(p.code)+'</b> · '+esc(p.discount_type==='percentage'?p.discount_value+'%':money(p.discount_value))+' · '+(p.is_active?'Active':'Inactive')+'<p class="muted">Minimum '+money(p.min_subtotal)+' · Uses '+(p.usage_limit??'unlimited')+' · Expires '+(p.ends_at?new Date(p.ends_at).toLocaleDateString('en-NG'):'never')+'</p>'+(p.is_active?'<button class="btn small light" type="button" data-promo-deactivate="'+p.id+'">Deactivate</button>':'')+'</div>').join('')||'<p class="muted">No promotional codes created.</p>';
}
async function validateCheckoutPromo(){
 const field=$('#checkoutPromoCode'),feedback=$('#promoCodeFeedback');if(!field||!feedback)return;
 const code=field.value.trim().toUpperCase();if(!code){feedback.textContent='Enter a promo code first.';return}
 if(!user){feedback.textContent='Sign in to validate a promotion.';return}
 const rows=Object.entries(cart).map(([id,quantity])=>({p:products.find(x=>x.id===id),quantity})).filter(x=>x.p);
 if(!rows.length||rows.some(x=>x.p.price==null)){feedback.textContent='Promotions apply to priced products only.';return}
 const currencies=[...new Set(rows.map(x=>String(x.p.currency||'NGN').toUpperCase()))];if(currencies.length!==1){feedback.textContent='Use one currency per order.';return}
 const subtotal=rows.reduce((n,x)=>n+Number(x.p.price||0)*x.quantity,0);
 feedback.textContent='Checking promotion…';
 const {data,error}=await supabase.rpc('validate_marketplace_promo',{p_code:code,p_subtotal:subtotal,p_currency:currencies[0]});
 if(error){feedback.textContent='Promotion could not be checked. Please try again.';return}
 if(!data?.valid){feedback.textContent=data?.message||'This code cannot be applied.';return}
 field.value=data.code;feedback.textContent='✓ '+data.message+' · Discount '+money(data.discount_amount,currencies[0])+' (confirmed again when the order is placed).';
}
$('#applyPromoCode')?.addEventListener('click',validateCheckoutPromo);
$('#checkoutPromoCode')?.addEventListener('change',()=>{if($('#promoCodeFeedback'))$('#promoCodeFeedback').textContent='Select Apply code to validate this promotion.'});
$('#reorderReminderOptIn')?.addEventListener('change',async e=>{
 if(!user){e.target.checked=false;return}
 const {error}=await supabase.from('customer_notification_preferences').upsert({user_id:user.id,reorder_reminders_enabled:e.target.checked,updated_at:new Date().toISOString()},{onConflict:'user_id'});
 $('#reminderPreferenceFeedback').textContent=error?'Preference could not be saved. Please try again.':(e.target.checked?'In-app reorder reminders enabled.':'In-app reorder reminders turned off.');
 if(error)e.target.checked=!e.target.checked;
});
$('#promoAdminForm')?.addEventListener('submit',async e=>{
 e.preventDefault();if(!isAdmin())return;const form=e.currentTarget,fd=new FormData(form),feedback=$('#promoAdminFeedback'),btn=form.querySelector('button[type="submit"]');
 const value=Number(fd.get('discount_value')),type=String(fd.get('discount_type')),currency=String(fd.get('currency')||'');if(!Number.isFinite(value)||value<=0||(type==='percentage'&&value>100)){feedback.textContent='Enter a valid discount (percentage must be 1–100).';return}if((type==='fixed'||Number(fd.get('max_discount')||0)>0||Number(fd.get('min_subtotal')||0)>0)&&!currency){feedback.textContent='Choose a currency for fixed discounts, maximum discounts or minimum order values.';return}
 btn.disabled=true;feedback.textContent='Creating code…';
 const ends=fd.get('ends_at')?new Date(String(fd.get('ends_at'))+'T23:59:59').toISOString():null;
 const {error}=await supabase.from('promo_codes').insert({code:String(fd.get('code')).trim().toUpperCase(),discount_type:type,discount_value:value,currency:currency||null,max_discount:fd.get('max_discount')?Number(fd.get('max_discount')):null,min_subtotal:Number(fd.get('min_subtotal')||0),usage_limit:fd.get('usage_limit')?Number(fd.get('usage_limit')):null,ends_at:ends,created_by:user.id});
 feedback.textContent=error?'Could not create code: '+error.message:'Promo code created.';
 if(!error){form.reset();await loadPromoAdmin()}btn.disabled=false;
});
$('#promoAdminList')?.addEventListener('click',async e=>{
 const b=e.target.closest('[data-promo-deactivate]');if(!b||!isAdmin())return;b.disabled=true;
 const {error}=await supabase.from('promo_codes').update({is_active:false}).eq('id',b.dataset.promoDeactivate);
 if(error){toast('Could not deactivate promo code.');b.disabled=false}else{toast('Promo code deactivated.');await loadPromoAdmin()}
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-alert-read]');if(!b||!user)return;
 b.disabled=true;const {error}=await supabase.from('marketplace_alerts').update({read_at:new Date().toISOString()}).eq('id',b.dataset.alertRead).eq('recipient_user_id',user.id);
 if(error){b.disabled=false;toast('Could not update alert.')}else{b.textContent='Read';b.disabled=true;b.closest('.admin-row')?.classList.add('muted')}
});

$('#copyReferralLink').addEventListener('click',()=>copyText($('#myReferralLink').value));$('#shareReferralLink').addEventListener('click',()=>{const url=$('#myReferralLink').value;if(!url||url.startsWith('Preparing'))return;if(navigator.share)navigator.share({title:'Join me on Iyanda One',text:'Discover businesses, products and services on Iyanda One.',url}).catch(()=>{});else copyText(url)});
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>modal(b.dataset.close,false)));
document.querySelectorAll('.modal').forEach(m=>m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('show')}));
$('#sellerDirectory').addEventListener('click',e=>{const share=e.target.closest('[data-store-share]');if(share){const referralCode=$('#myReferralLink')?.value.match(/[?&]ref=([^&]+)/)?.[1];const link='https://iyanda-unified.vercel.app/?store='+encodeURIComponent(share.dataset.storeShare)+(referralCode?'&ref='+encodeURIComponent(referralCode)+'&src=seller_store':'');if(navigator.share)navigator.share({title:share.dataset.storeLabel+' on Iyanda One',text:'Discover this business on Iyanda One.',url:link}).catch(()=>{});else copyText(link);return}const b=e.target.closest('[data-store-filter]');if(!b)return;activeSellerId=b.dataset.storeFilter;activeSellerName=b.dataset.storeName||'';activeCategory='All';renderFilters();renderProducts();document.querySelector('#shop').scrollIntoView({behavior:'smooth'});});
$('#filters').addEventListener('click',e=>{if(!e.target.closest('[data-clear-store]'))return;activeSellerId=null;activeSellerName='';renderFilters();renderProducts()});
$('#filters').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;activeCategory=b.dataset.cat;renderFilters();renderProducts()});
$('#productSearch').addEventListener('input',renderProducts);
$('#products').addEventListener('click',e=>{const share=e.target.closest('[data-product-share]');if(share){const referralCode=$('#myReferralLink')?.value.match(/[?&]ref=([^&]+)/)?.[1];const link='https://iyanda-unified.vercel.app/?product='+encodeURIComponent(share.dataset.productShare)+(referralCode?'&ref='+encodeURIComponent(referralCode)+'&src=product_share':'');if(navigator.share)navigator.share({title:share.dataset.productLabel+' on Iyanda One',text:'Discover this listing on Iyanda One.',url:link}).catch(()=>{});else copyText(link);return}const b=e.target.closest('[data-add]');if(!b)return;const p=products.find(x=>x.id===b.dataset.add);if(!p)return;const stock=Math.max(0,Number(p.stock_quantity)||0);if(stock<=0){wa('Hello Iyanda, please confirm availability and price for '+p.name+'.');return}if((cart[p.id]||0)>=stock){toast('Only '+stock+' unit(s) currently available for '+p.name+'.');return}const current=Object.keys(cart).map(id=>products.find(x=>x.id===id)).filter(Boolean);if(current.length&&current.some(x=>(x.currency||'NGN')!==(p.currency||'NGN'))){toast('Keep one currency per order. Complete or clear your current cart before adding '+(p.currency||'NGN')+' products.');return}cart[p.id]=(cart[p.id]||0)+1;saveCart();toast(p.name+' added to cart')});
$('#cartItems').addEventListener('click',e=>{const b=e.target.closest('[data-qty]');if(!b)return;const id=b.dataset.qty,p=products.find(x=>x.id===id);if(!p)return;const stock=Math.max(0,Number(p.stock_quantity)||0),next=(cart[id]||0)+Number(b.dataset.delta);if(next>stock){toast('Only '+stock+' unit(s) currently available for '+p.name+'.');return}if(next<=0)delete cart[id];else cart[id]=next;saveCart();renderCart()});
$('#checkoutForm').addEventListener('submit',async e=>{e.preventDefault();if(!user){modal('cartModal',false);openAuth();toast('Sign in before placing an online order.');return}const rows=Object.entries(cart).map(([id,quantity])=>({p:products.find(x=>x.id===id),product_id:id,quantity})).filter(x=>x.p);if(!rows.length)return;const f=new FormData(e.currentTarget);const redeem_points=Math.max(0,Math.floor(Number(f.get('redeem_points')||0))),customer_name=String(f.get('name')||'').trim(),phone=String(f.get('phone')||'').trim(),delivery_address=String(f.get('address')||'').trim(),fulfilment_method=f.get('fulfilment_method'),delivery_type=fulfilment_method==='collection'?'collection':f.get('delivery_type'),parcel_weight_band=f.get('parcel_weight_band')||'0_2kg',delivery_country_code=String(f.get('delivery_country_code')||'').trim().toUpperCase(),delivery_region=String(f.get('delivery_region')||'').trim(),delivery_city=String(f.get('delivery_city')||'').trim(),delivery_postal_code=String(f.get('delivery_postal_code')||'').trim(),payment_preference=f.get('payment_preference'),customerNotes=String(f.get('notes')||'').trim(),notes=['Fulfilment: '+(fulfilment_method==='collection'?'Collection / pickup':delivery_type==='doorstep'?'Doorstep delivery':'Terminal pickup'),'Parcel weight: '+(parcel_weight_band==='over_2kg'?'Above 2kg':'0–2kg'),'Payment preference: '+({paystack:'Pay online with Paystack',confirm_with_iyanda:'Confirm payment options with Iyanda',bank_transfer:'Bank transfer — request verified payment details',pay_on_collection:'Pay on collection (subject to confirmation)'}[payment_preference]||'Confirm with Iyanda'),customerNotes].filter(Boolean).join('\n');if(redeem_points>0&&redeem_points<500){toast('At least 500 points (₦500) are required to redeem rewards.');return}if(redeem_points>availableRewardPoints){toast('You do not have enough reward points. Available: '+availableRewardPoints);return}if(redeem_points>0&&String(rows[0].p.currency||'NGN').toUpperCase()!=='NGN'){toast('Rewards redemption is currently available for NGN orders only.');return}if(redeem_points>0&&rows.some(x=>x.p.price==null)){toast('Rewards cannot be redeemed on orders that require a price quotation.');return}if(rows.some(x=>x.p.price==null)){const msg='Hello Iyanda, I would like a quotation for:\n'+rows.map(x=>x.p.name+' × '+x.quantity).join('\n')+'\nName: '+customer_name+'\nPhone: '+phone+'\nDelivery: '+delivery_address+'\nNotes: '+notes;wa(msg);return}const btn=e.submitter;btn.disabled=true;btn.textContent='Placing order…';try{const {data:{session:s}}=await supabase.auth.getSession();const response=await fetch(SUPABASE_URL+'/functions/v1/create-order',{method:'POST',headers:{'Content-Type':'application/json',apikey:SUPABASE_KEY,Authorization:'Bearer '+s.access_token},body:JSON.stringify({customer_name,phone,delivery_address,notes,fulfilment_method,delivery_country_code,delivery_region,delivery_city,delivery_postal_code,delivery_type,parcel_weight_band,redeem_points,promo_code:String(f.get("promo_code")||"").trim().toUpperCase()||null,items:rows.map(x=>({product_id:x.product_id,quantity:x.quantity}))})});const result=await response.json();if(!response.ok)throw new Error(result.error||'Order could not be placed');cart={};saveCart();modal('cartModal',false);if(payment_preference==='paystack'){const payment=await fetch(SUPABASE_URL+'/functions/v1/iyanda-payment',{method:'POST',headers:{'Content-Type':'application/json',apikey:SUPABASE_KEY,Authorization:'Bearer '+s.access_token},body:JSON.stringify({action:'initialize',order_id:result.order.id})});const pay=await payment.json();if(!payment.ok||!pay.authorization_url){alert('Your order '+result.order.order_number+' was created, but online payment could not start: '+(pay.error||'Please contact Iyanda. Your order has not been paid.'));await loadProducts();return}window.location.assign(pay.authorization_url);return}toast('Order '+result.order.order_number+' received.');alert('Your order reference is '+result.order.order_number+'.'+(fulfilment_method==='delivery'?'\\n'+(delivery_type==='doorstep'?'Doorstep delivery':'Terminal pickup')+' fee: '+money(result.order.delivery_fee,result.order.currency):'\\nCollection selected — no delivery fee.')+(result.order.delivery_quote_required?'\\nDelivery quote required: Iyanda will confirm serviceability and fee before dispatch.':'\\nOrder total: '+money(result.order.total,result.order.currency))+ '\\nThe Iyanda team will confirm the details.');await loadProducts()}catch(err){toast(err.message||'Order failed.')}finally{btn.disabled=false;btn.textContent='Place order'}});
$('#orderIssueForm').addEventListener('submit',async e=>{e.preventDefault();if(!user){openAuth();return}const form=e.currentTarget,f=new FormData(form),order_id=String(f.get('order_id')||''),issue_type=String(f.get('issue_type')||''),description=String(f.get('description')||'').trim(),btn=$('#orderIssueSubmit');if(!order_id||description.length<5){toast('Choose an order and describe the issue.');return}btn.disabled=true;try{const {error}=await supabase.from('order_issues').insert({order_id,user_id:user.id,issue_type,description});if(error)throw error;form.reset();toast('Your order issue has been submitted.');await loadCustomerOrderIssues()}catch(err){toast('Issue was not submitted: '+(err.message||'Please try again.'))}finally{btn.disabled=false}});
$('#supportForm').addEventListener('submit',async e=>{e.preventDefault();if(!user){openAuth();toast('Sign in to submit and track a support request.');return}const f=new FormData(e.currentTarget),btn=$('#supportSubmit'),customer_name=String(f.get('name')||'').trim(),phone=String(f.get('phone')||'').trim(),email=String(f.get('email')||'').trim(),subject=String(f.get('subject')||'').trim(),message=String(f.get('message')||'').trim();if(!message||!subject||!customer_name||!phone){toast('Complete your name, phone, category and message.');return}btn.disabled=true;btn.textContent='Sending…';$('#supportFeedback').textContent='Submitting your request…';try{const {data,error}=await supabase.from('support_messages').insert({user_id:user.id,customer_name,phone,email:email||null,subject,message}).select('id,reference_code').single();if(error)throw error;e.currentTarget.reset();$('#supportFeedback').textContent='Request submitted successfully. Your reference is '+data.reference_code+'. Track responses and status in My Account.';toast('Support request submitted. Reference: '+data.reference_code);await loadCustomerSupportHistory()}catch(err){$('#supportFeedback').textContent='Your request could not be submitted. Please try again or contact us on WhatsApp.';toast(err.message||'Support request failed.')}finally{btn.disabled=false;btn.textContent='Send support request'}});
function addBubble(text,who){const d=document.createElement('div');d.className='bubble '+(who==='me'?'me':'bot');const content=document.createElement('span');content.textContent=text;d.appendChild(content);if(who!=='me'){const listen=document.createElement('button');listen.type='button';listen.className='btn light small';listen.textContent='🔊 Listen';listen.style.marginTop='8px';listen.addEventListener('click',()=>speakIyanda(text));d.appendChild(listen)}$('#chatLog').appendChild(d);$('#chatLog').scrollTop=$('#chatLog').scrollHeight}
async function newConversation(){if(!user){openAuth();toast('Sign in to use private AI chat.');return}const {data,error}=await supabase.from('ai_conversations').insert({user_id:user.id,title:'New conversation'}).select('id').single();if(error){toast(error.message);return}conversationId=data.id;$('#chatLog').innerHTML='';addBubble('New conversation started. Ask me anything — farming, business, learning, technology or everyday topics.','bot')}
$('#newChat').addEventListener('click',newConversation);
$('#historyChat').addEventListener('click',async()=>{const panel=$('#aiHistory');if(panel.style.display!=='none'){panel.style.display='none';return}if(!user){openAuth();return}panel.style.display='grid';panel.textContent='Loading your recent conversations…';const {data,error}=await supabase.from('ai_conversations').select('id,title,updated_at').eq('user_id',user.id).order('updated_at',{ascending:false}).limit(15);if(error){panel.textContent='Could not load history: '+error.message;return}panel.innerHTML='';if(!data?.length){panel.textContent='No saved conversations yet.';return}data.forEach(c=>{const b=document.createElement('button');b.type='button';b.className='admin-row';b.style.textAlign='left';b.innerHTML='<b>'+esc(c.title||'New conversation')+'</b><br><small>'+new Date(c.updated_at).toLocaleString()+'</small>';b.addEventListener('click',()=>loadConversation(c.id));panel.appendChild(b)})});
async function loadConversation(id){if(!user)return;const {data:conv,error:ce}=await supabase.from('ai_conversations').select('id,title').eq('id',id).eq('user_id',user.id).single();if(ce){toast('Could not open conversation: '+ce.message);return}const {data,error}=await supabase.from('ai_messages').select('role,content,created_at').eq('conversation_id',id).eq('user_id',user.id).order('created_at',{ascending:true}).limit(200);if(error){toast('Could not load messages: '+error.message);return}conversationId=id;$('#chatLog').innerHTML='';(data||[]).forEach(m=>addBubble(m.content,m.role==='user'?'me':'bot'));if(!data?.length)addBubble('This conversation has no messages yet.','bot');$('#aiStatus').textContent=conv.title||'Saved conversation';$('#aiHistory').style.display='none';}
let pendingAiImages=[];
$('#attachAiImage').addEventListener('click',()=>$('#aiImageInput').click());
$('#aiImageInput').addEventListener('change',e=>{const files=[...e.target.files||[]];if(files.length>4){toast('Attach up to four images at a time.');e.target.value='';return}for(const file of files){if(!/^image\/(png|jpeg|webp|heic)$/i.test(file.type)||file.size>5*1024*1024){toast('Use PNG, JPG, WEBP or HEIC images up to 5 MB each.');e.target.value='';return}}pendingAiImages=files;$('#aiAttachmentStatus').textContent=files.length?files.length+' image(s) ready to send · choose again to replace':'No images attached';});
async function readAiImage(file){return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve({mime_type:file.type,data:String(reader.result).split(',')[1]||''});reader.onerror=()=>reject(new Error('Could not read the selected image.'));reader.readAsDataURL(file)})}

function aiVoiceLang(){const v=$('#aiVoiceLanguage')?.value||'auto';return v==='auto'?(navigator.language||'en-US'):v}
function speakIyanda(text){if(!('speechSynthesis'in window)||typeof SpeechSynthesisUtterance==='undefined'){toast('Speech playback is unavailable in this browser.');return}const clean=String(text||'').replace(/[*_#~`]/g,' ').replace(/\s+/g,' ').trim();if(!clean)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(clean),lang=aiVoiceLang(),voices=speechSynthesis.getVoices();u.lang=lang;u.voice=voices.find(v=>v.lang.toLowerCase()===lang.toLowerCase())||voices.find(v=>v.lang.toLowerCase().startsWith(lang.split('-')[0].toLowerCase()))||null;u.onstart=()=>$('#aiVoiceStatus').textContent='Iyanda AI is speaking…';u.onend=()=>$('#aiVoiceStatus').textContent='Speech finished';u.onerror=()=>$('#aiVoiceStatus').textContent='This device has no working voice for the selected language';speechSynthesis.speak(u)}
function startIyandaListening(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){toast('Microphone speech recognition is unavailable here. Try Chrome or your keyboard microphone.');$('#aiVoiceStatus').textContent='Speech recognition unsupported by this browser';return}if(window.iyandaRecognition){window.iyandaRecognition.stop();return}const r=new SR();window.iyandaRecognition=r;r.lang=aiVoiceLang();r.interimResults=true;r.continuous=false;r.onstart=()=>{$('#aiMic').textContent='■ Stop listening';$('#aiVoiceStatus').textContent='Listening in '+r.lang+'…'};r.onresult=e=>{let t='';for(let i=e.resultIndex;i<e.results.length;i++)t+=e.results[i][0].transcript;$('#aiInput').value=t};r.onerror=e=>$('#aiVoiceStatus').textContent=e.error==='not-allowed'?'Please allow microphone access':'Voice input: '+e.error;r.onend=()=>{window.iyandaRecognition=null;$('#aiMic').textContent='🎙 Speak';if($('#aiInput').value.trim())$('#aiVoiceStatus').textContent='Speech captured. Press Send.'};try{r.start()}catch(e){$('#aiVoiceStatus').textContent='Could not start microphone'}}
$('#aiMic').addEventListener('click',startIyandaListening);
$('#aiVoiceLanguage').addEventListener('change',()=>$('#aiVoiceStatus').textContent='Language: '+aiVoiceLang());
$('#sendAi').addEventListener('click',sendAi);$('#aiInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendAi()}});
async function sendAi(){const input=$('#aiInput'),message=input.value.trim(),files=pendingAiImages.slice();if(!message&&!files.length)return;if(!user){openAuth();toast('Sign in to use Iyanda AI.');return}if(!conversationId){await newConversation();if(!conversationId)return}const btn=$('#sendAi'),attach=$('#attachAiImage');btn.disabled=true;attach.disabled=true;btn.textContent='Thinking…';$('#aiStatus').textContent='Preparing your private request…';try{const attachments=await Promise.all(files.map(readAiImage));const visiblePrompt=message||'Please analyse the attached image and explain what you observe.';const {error:saveError}=await supabase.from('ai_messages').insert({conversation_id:conversationId,user_id:user.id,role:'user',content:visiblePrompt});if(saveError)throw saveError;input.value='';pendingAiImages=[];$('#aiImageInput').value='';$('#aiAttachmentStatus').textContent='';addBubble(visiblePrompt+(files.length?' · '+files.length+' image(s) attached':''),'me');const {data:{session:s}}=await supabase.auth.getSession();if(!s?.access_token)throw new Error('Your session has expired. Please sign in again.');$('#aiStatus').textContent='Iyanda AI is preparing a response…';const response=await fetch(SUPABASE_URL+'/functions/v1/iyanda-ai',{method:'POST',headers:{'Content-Type':'application/json',apikey:SUPABASE_KEY,Authorization:'Bearer '+s.access_token},body:JSON.stringify({conversation_id:conversationId,message:visiblePrompt,attachments})});const result=await response.json();if(!response.ok)throw new Error(result.error||'AI request failed');addBubble(result.answer,'bot');if($('#aiAutoSpeak').checked)speakIyanda(result.answer);$('#aiStatus').textContent='Private conversation · '+(result.model||'Iyanda AI')+(result.fallback_used?' · backup model':'')}catch(err){addBubble('I could not complete that request: '+(err.message||'Please try again.')+' Your message may already be saved in this conversation.','bot');$('#aiStatus').textContent='Request incomplete · please try again'}finally{btn.disabled=false;attach.disabled=false;btn.textContent='Send';input.focus()}}
const quiz=[{q:'Which nutrient is most associated with healthy leafy green growth in plants?',o:['Nitrogen','Sodium','Chlorine'],a:0,why:'Nitrogen supports leafy vegetative growth and is a key part of chlorophyll.'},{q:'What is the main purpose of vaccination in poultry?',o:['Increase feed colour','Help protect birds from specific diseases','Replace clean water'],a:1,why:'Vaccines help birds develop protection against targeted infectious diseases.'},{q:'Which record helps a business track money received and spent?',o:['Cashbook','Weather chart','Plant label'],a:0,why:'A cashbook records cash inflows and outflows.'}];let qi=0;
function renderQuiz(){const q=quiz[qi];$('#gameQuestion').textContent=q.q;$('#gameOptions').innerHTML=q.o.map((o,i)=>'<button class="game-option" data-answer="'+i+'">'+esc(o)+'</button>').join('');$('#gameFeedback').textContent='';$('#nextGame').classList.add('hidden');gameDone=false}
$('#gameOptions').addEventListener('click',async e=>{const b=e.target.closest('[data-answer]');if(!b||gameDone)return;gameDone=true;const correct=Number(b.dataset.answer)===quiz[qi].a;$('#gameFeedback').textContent=(correct?'Correct! ':'Not quite. ')+quiz[qi].why;$('#gameOptions').querySelectorAll('button').forEach(x=>x.disabled=true);if(user){const {error}=await supabase.from('game_scores').insert({user_id:user.id,game_key:'daily-quiz',score:correct?10:0});if(!error)toast('Your score has been saved.')}else $('#gameFeedback').textContent+=' Sign in to save your score.';$('#nextGame').classList.remove('hidden')});
$('#nextGame').addEventListener('click',()=>{qi=(qi+1)%quiz.length;renderQuiz()});
let farmOpsRows=[];
function farmOpsMoney(v){return money(Number(v)||0)}
function farmOpsDate(v){return v?new Date(v+'T00:00:00').toLocaleDateString('en-NG',{dateStyle:'medium'}):'—'}
async function loadFarmOperations(){
 if(!isAdmin())return;
 const box=$('#farmOpsList');box.innerHTML='<p class="muted">Loading farm and business records…</p>';
 const {data,error}=await supabase.from('iyanda_farm_operations').select('id,record_type,title,category,quantity,unit,amount,status,record_date,due_date,notes,created_at').order('record_date',{ascending:false}).limit(300);
 if(error){box.innerHTML='<p class="muted">Could not load records: '+esc(error.message)+'</p>';return}
 farmOpsRows=data||[];
 const sums=farmOpsRows.reduce((a,r)=>{if(r.record_type==='income')a.income+=Number(r.amount)||0;if(r.record_type==='expense')a.expense+=Number(r.amount)||0;if(r.record_type==='livestock')a.livestock++;if(r.record_type==='crop')a.crop++;return a},{income:0,expense:0,livestock:0,crop:0});
 $('#farmOpsStats').innerHTML=[['Crop records',sums.crop],['Livestock records',sums.livestock],['Recorded income',farmOpsMoney(sums.income)],['Recorded expenses',farmOpsMoney(sums.expense)],['Recorded balance',farmOpsMoney(sums.income-sums.expense)]].map(([k,v])=>'<div class="admin-row"><span class="muted">'+esc(k)+'</span><h3 style="margin:6px 0;color:var(--g)">'+esc(v)+'</h3></div>').join('');
 renderFarmOperations();
}
function renderFarmOperations(){
 const filter=$('#farmOpsFilter').value,rows=farmOpsRows.filter(r=>filter==='all'||r.record_type===filter);
 if(!rows.length){$('#farmOpsList').innerHTML='<p class="muted">No records in this category yet. Add your first record above.</p>';return}
 $('#farmOpsList').innerHTML=rows.map(r=>'<article class="admin-row"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><b>'+esc(r.title)+'</b><span class="pill">'+esc(r.record_type.replace('_',' '))+' · '+esc(r.status.replace('_',' '))+'</span></div><div class="muted">'+esc(r.category)+' · '+farmOpsDate(r.record_date)+(r.due_date?' · Due '+farmOpsDate(r.due_date):'')+'</div><div>'+(r.quantity!==null?esc(r.quantity)+' '+esc(r.unit||'units')+' · ':'')+(r.amount!==null?farmOpsMoney(r.amount):'')+'</div>'+(r.notes?'<p>'+esc(r.notes)+'</p>':'')+'<button class="btn light small" type="button" data-farm-delete="'+r.id+'">Delete record</button></article>').join('');
}
$('#farmOpsForm').addEventListener('submit',async e=>{
 e.preventDefault();if(!isAdmin())return;
 const form=e.currentTarget,fd=new FormData(form),btn=$('#farmOpsSave'),num=(key)=>{const v=String(fd.get(key)||'').trim();return v===''?null:Number(v)};
 const payload={record_type:fd.get('record_type'),title:String(fd.get('title')||'').trim(),category:String(fd.get('category')||'General').trim()||'General',quantity:num('quantity'),unit:String(fd.get('unit')||'').trim()||null,amount:num('amount'),status:fd.get('status'),record_date:fd.get('record_date'),due_date:fd.get('due_date')||null,notes:String(fd.get('notes')||'').trim(),created_by:user.id};
 if(!payload.title||!payload.record_date||[payload.quantity,payload.amount].some(v=>v!==null&&(!Number.isFinite(v)||v<0))){toast('Check the title, date and non-negative numeric values.');return}
 btn.disabled=true;btn.textContent='Saving…';
 try{const {error}=await supabase.from('iyanda_farm_operations').insert(payload);if(error)throw error;form.reset();$('#farmDate').value=new Date().toISOString().slice(0,10);$('#farmCategory').value='General';toast('Farm / business record saved.');await loadFarmOperations()}catch(err){toast('Record not saved: '+(err.message||'Please try again.'))}finally{btn.disabled=false;btn.textContent='Save farm / business record'}
});
$('#farmOpsFilter').addEventListener('change',renderFarmOperations);
$('#farmOpsRefresh').addEventListener('click',loadFarmOperations);
$('#farmOpsList').addEventListener('click',async e=>{const b=e.target.closest('[data-farm-delete]');if(!b||!isAdmin())return;if(!confirm('Delete this farm / business record?'))return;b.disabled=true;const {error}=await supabase.from('iyanda_farm_operations').delete().eq('id',b.dataset.farmDelete);if(error){toast('Record not deleted: '+error.message);b.disabled=false}else{toast('Record deleted.');await loadFarmOperations()}});
function setupDashboardAccordions(){
 document.querySelectorAll('.contact-panel').forEach(panel=>{
  if(panel.dataset.iyandaAccordion==='ready')return;
  if(!panel.querySelector('.admin-list, .admin-grid, form'))return;
  const heading=panel.querySelector(':scope > h3, :scope > h4');
  if(!heading)return;
  panel.dataset.iyandaAccordion='ready';
  const details=document.createElement('details');
  details.className=panel.className;
  details.style.cssText=panel.style.cssText;
  details.dataset.iyandaAccordion='ready';
  const summary=document.createElement('summary');
  summary.style.cssText='cursor:pointer;display:flex;align-items:center;gap:8px;list-style-position:inside;font-weight:700;min-height:42px;';
  const eyebrow=heading.previousElementSibling?.classList.contains('eyebrow')?heading.previousElementSibling:null;
  if(eyebrow){summary.appendChild(eyebrow);eyebrow.style.margin='0 4px 0 0';}
  const title=document.createElement('span');
  title.textContent=heading.textContent.trim();
  summary.appendChild(title);
  const content=document.createElement('div');
  content.className='dashboard-accordion-content';
  let node=heading.nextSibling;
  while(node){const next=node.nextSibling;content.appendChild(node);node=next;}
  heading.remove();
  details.append(summary,content);
  panel.replaceWith(details);
 });
}
function setupLongListAccordions(){
 const selectors='.feature-grid, .products, .menu-department-links, .home-discovery-grid, .admin-list, .creative-library';
 // Scan only the newly added subtree or the list that was directly changed.
 // This avoids a full-page query for every small DOM update on the site.
 const scan=(root=document)=>{
  const containers=[];
  if(root.nodeType===1&&root.matches?.(selectors))containers.push(root);
  root.querySelectorAll?.(selectors).forEach(container=>containers.push(container));
  containers.forEach(container=>{
   const existing=container.querySelector(':scope > details[data-iyanda-more]');
   if(existing){
    const content=existing.querySelector(':scope > .iyanda-more-content');
    // Keep newly appended list entries inside the collapsed area.
    if(content){
     [...container.children].filter(item=>item!==existing).slice(3).forEach(item=>content.appendChild(item));
     const count=content.children.length;
     const summary=existing.querySelector(':scope > summary');
     if(summary&&count)summary.textContent='Show '+count+' more '+(count===1?'item':'items');
     existing.dataset.itemCount=String(count+3);
    }
    return;
   }
   const items=[...container.children];
   if(items.length<=3)return;
   const hiddenItems=items.slice(3);
   const details=document.createElement('details');
   details.className='iyanda-more-items';
   details.dataset.iyandaMore='true';
   details.dataset.itemCount=String(items.length);
   const summary=document.createElement('summary');
   summary.textContent='Show '+hiddenItems.length+' more '+(hiddenItems.length===1?'item':'items');
   const content=document.createElement('div');
   content.className='iyanda-more-content';
   hiddenItems.forEach(item=>content.appendChild(item));
   details.append(summary,content);
   container.appendChild(details);
  });
 };
 scan();
 if(!document.documentElement.dataset.iyandaLongListObserver){
  document.documentElement.dataset.iyandaLongListObserver='ready';
  new MutationObserver(records=>{
   const changedRoots=new Set();
   records.forEach(record=>{
    const target=record.target;
    if(target.nodeType===1&&target.matches?.(selectors))changedRoots.add(target);
    record.addedNodes.forEach(node=>{if(node.nodeType===1)changedRoots.add(node);});
   });
   changedRoots.forEach(root=>scan(root));
  }).observe(document.body,{childList:true,subtree:true});
 }
}
setupLongListAccordions();
async function renderAdmin(){
 if(!isAdmin())return;
 setupDashboardAccordions();
 const [orders,support,pending,openTickets,allOrders]=await Promise.all([
  supabase.from('orders').select('id,order_number,customer_name,phone,delivery_address,notes,total,currency,status,review_status,payment_status,created_at').order('created_at',{ascending:false}).limit(12),
  supabase.from('support_messages').select('id,reference_code,customer_name,phone,email,subject,message,status,admin_response,replied_at,created_at,updated_at').order('created_at',{ascending:false}).limit(10),
  supabase.from('orders').select('id',{count:'exact',head:true}).in('status',['pending','confirmed','processing']),
  supabase.from('support_messages').select('id',{count:'exact',head:true}).in('status',['open','in_progress']),
  supabase.from('orders').select('total,currency,payment_status').limit(1000)
 ]);
 const {data:commissionRows,error:commissionError}=await supabase.from('marketplace_commissions').select('id,order_id,seller_id,product_name,currency,item_subtotal,commission_amount,seller_amount,status,created_at').order('created_at',{ascending:false}).limit(500);
 const commissionTotals={};(commissionRows||[]).forEach(x=>{const c=x.currency||'NGN';commissionTotals[c]??={sales:0,commission:0,earned:0,pending:0,void:0};commissionTotals[c].sales+=Number(x.item_subtotal)||0;commissionTotals[c].commission+=Number(x.commission_amount)||0;commissionTotals[c][x.status==='earned'?'earned':x.status==='pending'?'pending':'void']+=Number(x.commission_amount)||0});
 const commissionBox=$('#adminCommissionStats'),commissionList=$('#adminCommissionRows');if(commissionBox)commissionBox.innerHTML=commissionError?'<p>Commission ledger unavailable: '+esc(commissionError.message)+'</p>':Object.entries(commissionTotals).map(([c,t])=>'<div class="admin-row"><span class="muted">'+esc(c)+' · product sales</span><h3>'+money(t.sales,c)+'</h3><span class="muted">Earned commission: '+money(t.earned,c)+'</span><br><span class="muted">Pending: '+money(t.pending,c)+' · Voided: '+money(t.void,c)+'</span></div>').join('')||'<p class="muted">No commissions recorded yet.</p>';
 if(commissionList)commissionList.innerHTML=commissionError?'':(commissionRows||[]).slice(0,30).map(x=>'<div class="admin-row"><b>'+esc(x.product_name)+'</b> · '+money(x.item_subtotal,x.currency)+'<br><span class="muted">Commission: '+money(x.commission_amount,x.currency)+' · Seller share: '+money(x.seller_amount,x.currency)+' · '+esc(x.status)+'</span></div>').join('');
 const payoutAdminBox=$("#adminSellerPayouts");if(payoutAdminBox){const [{data:payouts,error:payoutErr},{data:sellers,error:sellerErr}]=await Promise.all([supabase.from("seller_payouts").select("id,seller_id,currency,amount,status,payout_reference,created_at").order("created_at",{ascending:false}).limit(100),supabase.from("seller_profiles").select("id,store_name,country_name,city,status").eq("status","approved").order("store_name")]);if(payoutErr||sellerErr){payoutAdminBox.textContent="Payout controls unavailable: "+(payoutErr||sellerErr).message}else{const sellerMap=new Map((sellers||[]).map(s=>[s.id,s]));payoutAdminBox.innerHTML='<div class="admin-row"><b>Create payout batches</b>'+(sellers||[]).map(s=>'<div class="daily-actions"><span>'+esc(s.store_name)+' · '+esc([s.city,s.country_name].filter(Boolean).join(", "))+'</span><button type="button" class="btn small" data-payout-create="'+s.id+'">Prepare earned balance</button></div>').join("")+'</div>'+(payouts||[]).map(p=>{const s=sellerMap.get(p.seller_id);return '<div class="admin-row"><b>'+esc(s?.store_name||"Seller") +'</b> · '+money(p.amount,p.currency)+' · <span class="pill">'+esc(p.status.replaceAll("_"," ")) +'</span><br><span class="muted">'+new Date(p.created_at).toLocaleString("en-NG")+(p.payout_reference?' · '+esc(p.payout_reference):"")+'</span><div class="daily-actions">'+(p.status==="pending_review"?'<button class="btn small" type="button" data-payout-action="approved" data-payout-id="'+p.id+'">Approve</button>':"")+(p.status==="approved"?'<button class="btn small" type="button" data-payout-action="paid" data-payout-id="'+p.id+'">Record transfer paid</button><button class="btn small outline" type="button" data-payout-action="failed" data-payout-id="'+p.id+'">Mark failed</button>':"")+(p.status==="failed"?'<button class="btn small" type="button" data-payout-action="approved" data-payout-id="'+p.id+'">Approve retry</button>':"")+'</div></div>'}).join("")||'<p class="muted">No payout batches created yet.</p>'}};
 const recoveryBox=$("#adminSellerRecoveries");if(recoveryBox){const {data:recoveries,error:recoveryError}=await supabase.from("seller_balance_recoveries").select("id,seller_id,commission_id,payout_id,currency,amount,reason,status,created_at").order("created_at",{ascending:false}).limit(100);const {data:recoverySellers}=await supabase.from("seller_profiles").select("id,store_name");if(recoveryError){recoveryBox.textContent="Recovery register unavailable: "+recoveryError.message}else{const names=new Map((recoverySellers||[]).map(s=>[s.id,s.store_name]));recoveryBox.innerHTML=(recoveries||[]).map(r=>'<div class="admin-row"><b>'+esc(names.get(r.seller_id)||"Seller")+'</b> · '+money(r.amount,r.currency)+' · '+esc(r.status)+'<br><span class="muted">Reason: '+esc(r.reason.replaceAll("_"," "))+' · '+new Date(r.created_at).toLocaleDateString("en-NG")+'</span>'+(r.status==="outstanding"?'<div class="daily-actions"><button class="btn small" type="button" data-recovery-action="recovered" data-recovery-id="'+r.id+'">Record recovered</button><button class="btn small outline" type="button" data-recovery-action="written_off" data-recovery-id="'+r.id+'">Write off with approval</button></div>':"")+'</div>').join("")||'<p class="muted">No seller refund recoveries recorded.</p>'}};
 const activeProducts=products.filter(p=>p.is_active).length,lowStock=products.filter(p=>p.is_active&&Number(p.stock_quantity)<=5).length;
 const paidRevenueByCurrency=(allOrders.data||[]).filter(o=>['paid','success','completed'].includes(String(o.payment_status||'').toLowerCase())).reduce((acc,o)=>{const c=o.currency||'NGN';acc[c]=(acc[c]||0)+(Number(o.total)||0);return acc},{});const paidRevenue=Object.entries(paidRevenueByCurrency).map(([c,v])=>money(v,c)).join(' · ')||'—';
 $('#adminStats').innerHTML=[
  ['Active products',activeProducts],['Low-stock products',lowStock],['Orders to process',pending.count??'—'],['Open support tickets',openTickets.count??'—'],['Paid revenue by currency',paidRevenue]
 ].map(([label,value])=>'<div class="admin-row"><span class="muted">'+esc(label)+'</span><h3 style="margin:7px 0 0;color:var(--g)">'+esc(value)+'</h3></div>').join('');
 $('#adminOrders').innerHTML=orders.error?'<p>'+esc(orders.error.message)+'</p>':(orders.data||[]).map(o=>'<div class="admin-row"><b>'+esc(o.order_number)+'</b> · '+esc(o.customer_name)+'<br>'+esc(o.phone)+' · '+money(o.total,o.currency||'NGN')+'<br><span class="muted">'+esc(o.delivery_address||'No address supplied')+'</span><br><span class="muted">'+esc(o.notes||'No order notes')+'</span><br><span class="pill">Fulfilment: '+esc(o.status)+'</span> <select data-order="'+o.id+'" aria-label="Update fulfilment status">'+['pending','confirmed','processing','ready','shipped','delivered','cancelled'].map(st=>'<option value="'+st+'" '+(st===o.status?'selected':'')+'>'+st+'</option>').join('')+'</select><br><label>Review status <select data-review="'+o.id+'" aria-label="Update order review status">'+[['pending_review','Pending review'],['reviewed','Reviewed'],['approved','Approved']].map(([st,label])=>'<option value="'+st+'" '+(st===(o.review_status||'pending_review')?'selected':'')+'>'+label+'</option>').join('')+'</select></label><br><label>Payment status <select data-payment="'+o.id+'" aria-label="Update payment status">'+['unpaid','pending','paid','failed','refunded'].map(st=>'<option value="'+st+'" '+(st===o.payment_status?'selected':'')+'>'+st+'</option>').join('')+'</select></label> <span class="muted">Current: '+esc(o.payment_status)+'</span></div>').join('')||'<p class="muted">No orders yet.</p>';
 $('#adminSupport').innerHTML=support.error?'<p>'+esc(support.error.message)+'</p>':(support.data||[]).map(m=>'<article class="admin-row"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>'+esc(m.subject||'Customer message')+'</b><span class="pill">'+esc(m.status.replaceAll('_',' '))+'</span></div><b>'+esc(m.reference_code||String(m.id).slice(0,8).toUpperCase())+'</b><br>'+esc(m.customer_name||'')+' · '+esc(m.phone||'')+(m.email?' · '+esc(m.email):'')+'<p>'+esc(m.message)+'</p><label>Ticket status <select data-support-status="'+m.id+'" aria-label="Update support ticket status">'+['open','in_progress','resolved','closed'].map(st=>'<option value="'+st+'" '+(st===m.status?'selected':'')+'>'+st.replaceAll('_',' ')+'</option>').join('')+'</select></label><label style="display:block;margin-top:10px">Response to customer<textarea data-support-response="'+m.id+'" maxlength="5000" placeholder="Write a helpful response…">'+esc(m.admin_response||'')+'</textarea></label><div class="daily-actions"><button type="button" class="btn small" data-support-reply="'+m.id+'">Save response</button><span class="muted">'+(m.replied_at?'Last replied '+new Date(m.replied_at).toLocaleString('en-NG'):'No response sent yet')+'</span></div></article>').join('')||'<p class="muted">No support messages yet.</p>';
 renderAdminProducts();loadSellerApplicationsAdmin();loadOrderIssuesAdmin();loadMarketplaceAlerts();
 $("#adminSellerPayouts").parentElement.addEventListener("click",async e=>{if(!isAdmin())return;const create=e.target.closest("[data-payout-create]"),action=e.target.closest("[data-payout-action]"),recovery=e.target.closest("[data-recovery-action]");if(!create&&!action&&!recovery)return;const btn=create||action||recovery;btn.disabled=true;try{if(recovery){const note=prompt("Record the evidence or approval note for this recovery resolution:");if(!note)return;const {error}=await supabase.rpc("admin_resolve_seller_recovery",{p_recovery_id:recovery.dataset.recoveryId,p_resolution:recovery.dataset.recoveryAction,p_note:note});if(error)throw error;toast("Refund recovery resolution recorded.");}else if(create){const currency=(prompt("Currency for this seller payout (e.g. NGN):","NGN")||"NGN").trim().toUpperCase();if(!currency)return;const {data,error}=await supabase.rpc("admin_create_seller_payout",{p_seller_id:create.dataset.payoutCreate,p_currency:currency});if(error)throw error;if(data?.status==="no_eligible_earnings")toast("No unpaid earned balance is available for this seller.");else if(data?.status==="recovery_due")toast("Payout held: outstanding refund recovery of "+money(data.amount_on_hold,data.currency)+" must be resolved first.");else toast("Payout batch prepared for admin review.");}else{let reference=null;if(action.dataset.payoutAction==="paid"){reference=prompt("Enter the actual bank transfer reference. Do not mark paid before the transfer is complete.");if(!reference)return;}const note=prompt("Optional admin note:","")||null;const {error}=await supabase.rpc("admin_update_seller_payout",{p_payout_id:action.dataset.payoutId,p_decision:action.dataset.payoutAction,p_reference:reference,p_note:note});if(error)throw error;toast("Payout status updated.");}await renderAdmin();}catch(err){toast("Payout action failed: "+(err.message||"Please retry."));}finally{btn.disabled=false;}});

}

async function loadFraudKnowledge(){
 const box=$("#fraudPatternLibrary"),status=$("#fraudModelStatus"),cases=$("#fraudCaseLibrary");if(!box||!status||!isAdmin())return;
 const [{data:patterns,error:patternError},{data:models,error:modelError},{data:casesData,error:casesError}]=await Promise.all([
  supabase.from("marketplace_fraud_patterns").select("id,name,category,description,indicators,recommended_action,base_risk,source_name,source_url").eq("enabled",true).order("category").order("name"),
  supabase.from("marketplace_fraud_model_registry").select("model_name,model_version,model_status,training_rows,fraud_labels,notes,created_at").order("created_at",{ascending:false}).limit(1),
  supabase.from("marketplace_fraud_case_intelligence").select("id,title,geography,period,case_scale,fraud_type,documented_summary,observable_patterns,marketplace_relevance,recommended_controls,source_name,source_url,evidence_quality,is_aggregate").order("geography").order("title")
 ]);
 status.innerHTML=modelError?'<b>Model registry unavailable</b> · '+esc(modelError.message):(models||[]).map(m=>'<b>'+esc(m.model_name)+' v'+esc(m.model_version)+'</b> · <span class="pill">'+esc(m.model_status.replaceAll("_"," "))+'</span><p>'+esc(m.notes||"")+'</p><small>Training rows: '+esc(m.training_rows??0)+' · Confirmed fraud labels: '+esc(m.fraud_labels??0)+'</small>').join("")||"No model registry entry.";
 box.innerHTML=patternError?'<p class="muted">Pattern library unavailable: '+esc(patternError.message) : (patterns||[]).map(p=>'<div class="admin-row"><b>'+esc(p.name)+'</b> · <span class="pill">'+esc(p.base_risk)+'</span><p>'+esc(p.description)+'</p><small><b>Indicators:</b> '+(p.indicators||[]).map(esc).join(" · ")+'</small><p><b>Recommended response:</b> '+esc(p.recommended_action)+'</p><small>Source: <a href="'+esc(p.source_url)+'" target="_blank" rel="noopener noreferrer">'+esc(p.source_name)+'</a></small></div>').join("")||'<p class="muted">No enabled fraud patterns.</p>';
 if(cases)cases.innerHTML=casesError?'<p class="muted">Case intelligence unavailable: '+esc(casesError.message):(casesData||[]).map(c=>'<div class="admin-row"><b>'+esc(c.title)+'</b> · <span class="pill">'+esc(c.case_scale.replaceAll("_"," "))+'</span><p><small>'+esc(c.geography)+' · '+esc(c.period||"Date not specified")+' · '+esc(c.fraud_type.replaceAll("_"," "))+'</small></p><p>'+esc(c.documented_summary)+'</p><small><b>Observed patterns:</b> '+(c.observable_patterns||[]).map(esc).join(" · ")+'</small><p><b>Iyanda relevance:</b> '+esc(c.marketplace_relevance)+'</p><small><b>Controls:</b> '+(c.recommended_controls||[]).map(esc).join(" · ")+'</small><p><small>Evidence: '+esc(c.evidence_quality.replaceAll("_"," "))+(c.is_aggregate?' · Aggregate report':'')+' · <a href="'+esc(c.source_url)+'" target="_blank" rel="noopener noreferrer">'+esc(c.source_name)+'</a></small></p></div>').join("")||'<p class="muted">No documented cases available.</p>';
}
async function loadFraudPredictions(){
 const box=$("#fraudPredictionQueue"),stats=$("#fraudPredictionStats");if(!box||!isAdmin())return;
 const [{data:predictions,error},{data:feedback}]=await Promise.all([
  supabase.from("marketplace_fraud_predictions").select("id,order_id,user_id,score,risk_band,model_version,reasons,features,evaluated_at").order("score",{ascending:false}).order("evaluated_at",{ascending:false}).limit(50),
  supabase.from("marketplace_fraud_feedback").select("order_id,outcome,reason,reviewed_at")
 ]);
 if(error){box.innerHTML='<p class="muted">Prediction monitor unavailable: '+esc(error.message)+'</p>';return}
 const rows=predictions||[],ids=rows.map(p=>p.order_id);
 const {data:orders}=ids.length?await supabase.from("orders").select("id,order_number,total,currency,payment_status,created_at").in("id",ids):{data:[]};
 const orderMap=new Map((orders||[]).map(o=>[o.id,o])),feedbackMap=new Map((feedback||[]).map(f=>[f.order_id,f]));
 const labelled=feedback||[],counts={low:0,medium:0,high:0,critical:0};
 rows.forEach(p=>counts[p.risk_band]=(counts[p.risk_band]||0)+1);
 if(stats)stats.innerHTML=[["Scored orders",rows.length],["High / critical",counts.high+counts.critical],["Confirmed fraud",labelled.filter(f=>f.outcome==="confirmed_fraud").length],["Legitimate",labelled.filter(f=>f.outcome==="legitimate").length]].map(([k,v])=>'<div class="admin-row"><span class="muted">'+esc(k)+'</span><h3 style="margin:5px 0">'+v+'</h3></div>').join("");
 box.innerHTML=rows.map(p=>{const o=orderMap.get(p.order_id)||{},f=feedbackMap.get(p.order_id);return '<div class="admin-row"><b>Order '+esc(o.order_number||p.order_id.slice(0,8))+'</b> · <span class="pill">'+esc(p.risk_band)+'</span> · <b>'+p.score+'/100</b><p>'+esc(o.total==null?"":money(o.total,o.currency))+' · '+esc(o.payment_status||"")+' · '+new Date(p.evaluated_at).toLocaleString("en-NG")+'</p><small><b>Why it was flagged:</b> '+((p.reasons||[]).map(esc).join(" · ")||"No configured risk indicators")+'</small><p><small>Model '+esc(p.model_version)+' · Shadow only · No automated action</small></p>'+(f?'<p><b>Reviewed outcome:</b> '+esc(f.outcome.replaceAll("_"," "))+' · '+esc(f.reason)+'</p>':'<div class="daily-actions"><button type="button" class="btn small" data-fraud-feedback="confirmed_fraud" data-order-id="'+p.order_id+'" data-prediction-id="'+p.id+'">Confirm fraud</button><button type="button" class="btn small light" data-fraud-feedback="legitimate" data-order-id="'+p.order_id+'" data-prediction-id="'+p.id+'">Mark legitimate</button><button type="button" class="btn small outline" data-fraud-feedback="inconclusive" data-order-id="'+p.order_id+'" data-prediction-id="'+p.id+'">Inconclusive</button></div>')+'</div>'}).join("")||'<p class="muted">No scored orders yet. New orders will appear here.</p>';
}
async function loadMarketplaceAlerts(){
 if(!user)return;
 const adminBox=$("#adminAlerts"),riskBox=$("#adminRiskQueue");
 if(isAdmin()){
  await loadFraudKnowledge();
  const [{data:alerts,error:alertError},{data:risks,error:riskError}]=await Promise.all([
   supabase.from("marketplace_alerts").select("id,category,severity,title,message,created_at,read_at,related_order_id").eq("audience","admin").order("created_at",{ascending:false}).limit(40),
   supabase.from("marketplace_risk_events").select("id,event_type,severity,risk_score,description,evidence,status,created_at,order_id").in("status",["open","reviewing"]).order("created_at",{ascending:false}).limit(50)
  ]);
  if(adminBox)adminBox.innerHTML=alertError?'<p class="muted">Alerts unavailable: '+esc(alertError.message)+'</p>':(alerts||[]).map(a=>'<div class="admin-row"><b>'+esc(a.title)+'</b> · <span class="pill">'+esc(a.severity)+'</span><p>'+esc(a.message)+'</p><span class="muted">'+esc(a.category)+' · '+new Date(a.created_at).toLocaleString("en-NG")+'</span>'+(a.read_at?'':' <button type="button" class="btn small light" data-alert-read="'+a.id+'">Mark read</button>')+'</div>').join("")||'<p class="muted">No new alerts.</p>';
  if(riskBox)riskBox.innerHTML=riskError?'<p class="muted">Risk queue unavailable: '+esc(riskError.message)+'</p>':(risks||[]).map(r=>'<div class="admin-row"><b>'+esc(r.event_type.replaceAll("_"," "))+'</b> · <span class="pill">'+esc(r.severity)+'</span> · Risk score '+esc(r.risk_score)+'/100<br><p>'+esc(r.description)+'</p><span class="muted">'+new Date(r.created_at).toLocaleString("en-NG")+' · '+esc(r.status)+'</span><div class="daily-actions">'+(r.status==="open"?'<button type="button" class="btn small" data-risk-status="reviewing" data-risk-id="'+r.id+'">Start review</button>':'')+'<button type="button" class="btn small light" data-risk-status="cleared" data-risk-id="'+r.id+'">Clear signal</button><button type="button" class="btn small outline" data-risk-status="confirmed" data-risk-id="'+r.id+'">Confirm after investigation</button></div></div>').join("")||'<p class="muted">No open risk signals.</p>';
 }else{
  const sellerBox=$("#sellerAlerts"),customerBox=$("#customerAlerts");
  const [{data:sellerAlerts,error:sellerError},{data:customerAlerts,error:customerError}]=await Promise.all([
   supabase.from("marketplace_alerts").select("id,severity,title,message,created_at,read_at").eq("recipient_user_id",user.id).eq("audience","seller").order("created_at",{ascending:false}).limit(30),
   supabase.from("marketplace_alerts").select("id,severity,title,message,created_at,read_at").eq("recipient_user_id",user.id).eq("audience","customer").order("created_at",{ascending:false}).limit(30)
  ]);
  const renderAlerts=(box,data,error,empty)=>{if(!box)return;box.innerHTML=error?'<p class="muted">Alerts unavailable.</p>':(data||[]).map(a=>'<div class="admin-row"><b>'+esc(a.title)+'</b> · '+esc(a.severity)+'<p>'+esc(a.message)+'</p><span class="muted">'+new Date(a.created_at).toLocaleString("en-NG")+'</span>'+(a.read_at?'':' <button type="button" class="btn small light" data-alert-read="'+a.id+'">Mark read</button>')+'</div>').join("")||'<p class="muted">'+empty+'</p>'};
  renderAlerts(sellerBox,sellerAlerts,sellerError,"No seller alerts yet.");
  renderAlerts(customerBox,customerAlerts,customerError,"No customer alerts yet.");
 }
}
async function loadSellerInsights(){
 const summary=$("#sellerInsightsSummary"),details=$("#sellerInsightsDetails");
 if(!summary||!details||!user)return;
 const {data:store,error:storeError}=await supabase.from("seller_profiles").select("id").eq("user_id",user.id).eq("status","approved").maybeSingle();
 if(storeError||!store){summary.textContent="Seller insights are available after your store is approved.";return}
 const [{data:items,error},{data:listings,error:listingsError}]=await Promise.all([
  supabase.rpc("get_seller_sales_insights"),
  supabase.from("products").select("name,stock_quantity,is_active").eq("seller_id",store.id).eq("is_active",true).order("stock_quantity",{ascending:true}).limit(100)
 ]);
 if(error||listingsError){summary.textContent="Sales insights temporarily unavailable.";details.textContent="Please refresh later.";return}
 const valid=Array.isArray(items)?items:[];
 const byCurrency=new Map(),top=new Map();
 for(const x of valid){
  const c=x.currency||"NGN",line=Number(x.line_total)||0,qty=Number(x.quantity)||0,d=new Date(x.orders.created_at);
  if(!byCurrency.has(c))byCurrency.set(c,{gross:0,units:0,recent:0,prior:0});
  const t=byCurrency.get(c);t.gross+=line;t.units+=qty;
  if(d>=new Date(Date.now()-30*86400000))t.recent+=line;
  else if(d>=new Date(Date.now()-60*86400000))t.prior+=line;
  top.set(x.product_name,(top.get(x.product_name)||0)+qty);
 }
 const cards=[];
 for(const [c,t] of byCurrency){
  const trend=t.prior===0?(t.recent>0?"New sales":"Not enough history"):((t.recent-t.prior)/t.prior*100).toFixed(1)+"% vs previous 30 days";
  cards.push(["Paid product sales · "+c,money(t.gross,c)],["Estimated 10% commission · "+c,money(t.gross*.10,c)],["Seller share before other adjustments · "+c,money(t.gross*.90,c)],["Last 30 days · "+c,money(t.recent,c)],["Sales trend · "+c,trend]);
 }
 const totalUnits=valid.reduce((n,x)=>n+(Number(x.quantity)||0),0);
 cards.unshift(["Paid units sold",totalUnits]);
 summary.innerHTML=cards.map(([k,v])=>'<div class="admin-row"><span class="muted">'+esc(k)+'</span><h3 style="margin:7px 0 0;color:var(--g)">'+esc(v)+'</h3></div>').join("")||'<p class="muted">No paid sales recorded yet.</p>';
 const low=(listings||[]).filter(p=>Number(p.stock_quantity)<=5);
 details.innerHTML='<div class="admin-row"><b>Top products by units sold</b><br>'+([...top.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([n,q])=>esc(n)+' · '+q+' units').join("<br>")||'<span class="muted">No paid sales yet.</span>')+'</div><div class="admin-row"><b>Inventory needing attention</b><br>'+(low.map(p=>esc(p.name)+' · '+p.stock_quantity+' left').join("<br>")||'<span class="muted">No active listings at or below five units.</span>')+'</div><p class="muted">Insights use paid, non-cancelled and non-refunded order items. Sales are separated by currency. Estimated seller share is before payout adjustments, refunds, taxes or separately disclosed payment-processing fees.</p>';
}
document.addEventListener("click",async e=>{
 const read=e.target.closest("[data-alert-read]"),risk=e.target.closest("[data-risk-status]"),fraudFeedback=e.target.closest("[data-fraud-feedback]");
 if(read){if(!user)return;const {error}=await supabase.from("marketplace_alerts").update({read_at:new Date().toISOString()}).eq("id",read.dataset.alertRead);if(error){toast("Could not update alert.");return}await loadMarketplaceAlerts()}
 if(risk){if(!isAdmin())return;const note=prompt("Add an investigation note (required):");if(!note||!note.trim())return;risk.disabled=true;const {error}=await supabase.from("marketplace_risk_events").update({status:risk.dataset.riskStatus,reviewed_by:user.id,reviewed_at:new Date().toISOString(),evidence:{admin_note:note.trim()}}).eq("id",risk.dataset.riskId);if(error)toast("Risk review could not be saved: "+error.message);else{toast("Risk review updated.");await loadMarketplaceAlerts()}risk.disabled=false}
 if(fraudFeedback){if(!isAdmin())return;const reason=prompt("Explain the evidence for this outcome (required):");if(!reason||!reason.trim())return;fraudFeedback.disabled=true;const {error}=await supabase.from("marketplace_fraud_feedback").upsert({order_id:fraudFeedback.dataset.orderId,prediction_id:fraudFeedback.dataset.predictionId,outcome:fraudFeedback.dataset.fraudFeedback,reason:reason.trim(),evidence_note:reason.trim(),reviewed_by:user.id},{onConflict:"order_id"});if(error)toast("Outcome could not be saved: "+error.message);else{toast("Verified outcome saved for future model evaluation.");await loadFraudPredictions()}fraudFeedback.disabled=false}
});
async function loadSellerStore(){const portal=$("#sellerStorePortal");if(!portal)return;if(!user){portal.classList.add("hidden");return}const {data:store,error}=await supabase.from("seller_profiles").select("id,store_name,status").eq("user_id",user.id).maybeSingle();if(error||!store||store.status!=="approved"){portal.classList.add("hidden");return}portal.classList.remove("hidden");$("#sellerStoreHeading").textContent=store.store_name+" · Seller workspace";await loadSellerCommissionSummary();await loadSellerInsights();await loadMarketplaceAlerts();const {data,error:productsError}=await supabase.from("products").select("id,name,price,currency,stock_quantity,is_active,category").eq("seller_id",store.id).order("created_at",{ascending:false});const box=$("#sellerOwnProducts");if(productsError){box.textContent="Your listings could not be loaded.";return}box.innerHTML=(data||[]).map(p=>'<div class="admin-row"><b>'+esc(p.name)+'</b> · '+(p.price==null?"Quote required":money(p.price,p.currency))+'<br>'+esc(p.category)+' · Stock: '+esc(p.stock_quantity)+' · '+(p.is_active?"Active":"Hidden")+'<div class="daily-actions"><button class="btn small light" type="button" data-seller-stock="'+p.id+'">Adjust stock</button><button class="btn small outline" type="button" data-seller-toggle="'+p.id+'" data-active="'+(!p.is_active)+'">'+(p.is_active?"Hide listing":"Publish listing")+'</button></div></div>').join("")||'<p class="muted">You have not published any products yet.</p>';portal.dataset.storeId=store.id;await loadSellerOrderQueue()}
async function loadSellerCommissionSummary(){const summary=$("#sellerCommissionSummary"),rowsBox=$("#sellerCommissionRows");if(!summary||!rowsBox||!user)return;summary.textContent="Loading earnings…";const {data,error}=await supabase.from("marketplace_commissions").select("id,order_id,product_name,currency,item_subtotal,commission_amount,seller_amount,status,created_at,earned_at").order("created_at",{ascending:false}).limit(100);if(error){summary.textContent="Earnings statement is temporarily unavailable.";rowsBox.textContent="Please refresh later.";return}const rows=data||[],totals={};for(const x of rows){const c=x.currency||"NGN";totals[c]??={sales:0,commission:0,earned:0,pending:0};totals[c].sales+=Number(x.item_subtotal)||0;totals[c].commission+=Number(x.commission_amount)||0;totals[c][x.status==="earned"?"earned":x.status==="pending"?"pending":"void"]+=Number(x.seller_amount)||0}summary.innerHTML=Object.entries(totals).map(([c,t])=>'<div class="admin-row"><span class="muted">'+esc(c)+' · product sales</span><h3>'+money(t.sales,c)+'</h3><span class="muted">Commission: '+money(t.commission,c)+'</span><br><span class="muted">Earned seller share: '+money(t.earned,c)+'</span><br><span class="muted">Pending seller share: '+money(t.pending,c)+'</span></div>').join("")||'<p class="muted">No marketplace sales recorded yet.</p>';const payoutBox=$("#sellerPayoutHistory");if(payoutBox){const {data:payouts,error:payoutError}=await supabase.from("seller_payouts").select("id,currency,amount,status,payout_reference,created_at,paid_at").order("created_at",{ascending:false}).limit(50);payoutBox.innerHTML=payoutError?'<p class="muted">Payout history is temporarily unavailable.</p>':(payouts||[]).map(p=>'<div class="admin-row"><b>'+money(p.amount,p.currency)+'</b> · '+esc(p.status.replaceAll("_"," "))+'<br><span class="muted">Created '+new Date(p.created_at).toLocaleDateString("en-NG")+(p.payout_reference?' · Reference: '+esc(p.payout_reference):"")+(p.paid_at?' · Paid '+new Date(p.paid_at).toLocaleDateString("en-NG"):"")+'</span></div>').join("")||'<p class="muted">No payout records yet.</p>'}rowsBox.innerHTML=rows.map(x=>'<div class="admin-row"><b>'+esc(x.product_name)+'</b><br>'+money(x.item_subtotal,x.currency)+' · 10% commission: '+money(x.commission_amount,x.currency)+'<br><span class="muted">Your share: '+money(x.seller_amount,x.currency)+' · '+esc(x.status)+'</span></div>').join("")||'<p class="muted">Your sales statements will appear here.</p>'}
async function loadSellerOrderQueue(){const box=$("#sellerOrderQueue");if(!box||!user)return;const {data,error}=await supabase.rpc("get_seller_order_queue");if(error){box.textContent="Seller orders could not be loaded: "+error.message;return}const rows=Array.isArray(data)?data:[];box.innerHTML=rows.map(o=>'<article class="admin-row"><b>'+esc(o.order_number)+'</b> · '+esc(o.order_status)+'<br><span class="muted">'+new Date(o.created_at).toLocaleString("en-NG")+'</span><p><b>Customer:</b> '+esc(o.customer_name)+' · '+esc(o.phone)+'<br><b>Destination:</b> '+esc([o.delivery_address,o.delivery_city,o.delivery_region,o.delivery_country_code].filter(Boolean).join(", ")||"Collection / pickup")+'<br><b>Delivery status:</b> '+esc(o.delivery_status||"pending_confirmation")+'</p>'+((o.items||[]).map(i=>'<div>'+esc(i.product_name)+' × '+esc(i.quantity)+' · '+money(i.line_total,i.currency)+'</div>').join(""))+'<label>Update order status <select data-seller-order-status="'+esc(o.order_id)+'" aria-label="Update order status for '+esc(o.order_number)+'">'+['pending','confirmed','processing','ready','shipped','delivered','cancelled'].map(st=>'<option value="'+st+'" '+(st===o.order_status?'selected':'')+'>'+st+'</option>').join('')+'</select></label></article>').join("")||'<p class="muted">No orders containing your products yet.</p>'}
async function loadSellerApplication(){const box=$("#sellerApplicationStatus");if(!box)return;if(!user){box.textContent="Sign in to apply and track your application.";return}const {data,error}=await supabase.from("seller_applications").select("business_name,status,created_at,reviewed_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle();if(error){box.textContent="Application status is temporarily unavailable.";return}if(data){box.textContent="Latest application: "+data.business_name+" · "+data.status.replaceAll("_"," ")+" · Submitted "+new Date(data.created_at).toLocaleDateString("en-NG");}else{box.textContent="No seller application submitted yet."}await loadSellerStore()}
async function loadSellerApplicationsAdmin(){if(!isAdmin())return;const box=$("#sellerApplicationsAdmin");if(!box)return;const {data,error}=await supabase.from("seller_applications").select("id,business_name,contact_name,email,phone,country_name,region,city,business_category,business_description,registration_number,website_url,status,created_at").order("created_at",{ascending:false}).limit(100);if(error){box.textContent="Applications could not be loaded: "+error.message;return}box.innerHTML=(data||[]).map(a=>'<article class="admin-row"><b>'+esc(a.business_name)+'</b> · <span class="pill">'+esc(a.status)+'</span><br>'+esc(a.contact_name)+' · '+esc(a.phone)+' · '+esc(a.email||"No email")+'<br>'+esc([a.city,a.region,a.country_name].filter(Boolean).join(", "))+' · '+esc(a.business_category)+'<p>'+esc(a.business_description||"No description")+'</p>'+(a.registration_number?"Registration: "+esc(a.registration_number)+"<br>":"")+(a.website_url?'<a href="'+esc(a.website_url)+'" target="_blank" rel="noopener noreferrer">Business website ↗</a><br>':"")+'<small class="muted">Submitted '+new Date(a.created_at).toLocaleString("en-NG")+'</small><div class="daily-actions"><button type="button" class="btn small" data-seller-review="approved" data-application="'+a.id+'" '+(a.status==="approved"?"disabled":"")+">Approve seller</button><button type=\"button\" class=\"btn small light\" data-seller-review=\"under_review\" data-application=\""+a.id+"\">Mark under review</button><button type=\"button\" class=\"btn small outline\" data-seller-review=\"rejected\" data-application=\""+a.id+"\">Reject</button></div></article>").join("")||'<p class="muted">No seller applications yet.</p>'}
async function loadOrderIssuesAdmin(){if(!isAdmin())return;const box=$("#orderIssuesAdmin");const {data,error}=await supabase.from("order_issues").select("id,order_id,user_id,issue_type,description,status,resolution,created_at,orders(order_number,customer_name,phone)").order("created_at",{ascending:false}).limit(100);if(error){box.textContent="Order issues could not be loaded: "+error.message;return}box.innerHTML=(data||[]).map(i=>'<article class="admin-row"><b>'+esc(i.orders?.order_number||"Order")+'</b> · '+esc(i.issue_type.replaceAll("_"," "))+'<br>'+esc(i.orders?.customer_name||"Customer")+' · '+esc(i.orders?.phone||"")+'<br><span class="pill">'+esc(i.status)+'</span><p>'+esc(i.description)+'</p><label>Resolution / response<textarea data-issue-resolution="'+i.id+'" maxlength="3000">'+esc(i.resolution||"")+'</textarea></label><div class="daily-actions"><select data-issue-status="'+i.id+'">'+["open","under_review","awaiting_customer","resolved","rejected"].map(st=>'<option value="'+st+'" '+(st===i.status?"selected":"")+'>'+st.replaceAll("_"," ")+'</option>').join("")+'</select><button type="button" class="btn small" data-issue-save="'+i.id+'">Save review</button></div></article>').join("")||'<p class="muted">No order issues have been submitted.</p>'}
function renderAdminProducts(){
 if(!isAdmin())return;
 $('#adminProducts').innerHTML=products.map(p=>'<div class="admin-row"><b>'+esc(p.name)+'</b> · '+money(p.price,p.currency)+'<br><span class="muted">'+(Number(p.stock_quantity)<=5?'Low stock · ':'')+'Stock: '+esc(p.stock_quantity)+'</span><br><label>Adjust stock <input type="number" min="0" step="1" value="'+esc(p.stock_quantity)+'" data-stock="'+p.id+'" style="max-width:110px"></label> <label><input type="checkbox" data-active="'+p.id+'" '+(p.is_active?'checked':'')+'> Active in catalogue</label></div>').join('')||'<p class="muted">No products listed yet.</p>';
}
$('#productForm').addEventListener('submit',async e=>{e.preventDefault();if(!isAdmin())return;const f=new FormData(e.currentTarget),name=f.get('name').trim(),slug=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+Date.now().toString().slice(-5);const currency=String(f.get('currency')||'NGN').trim().toUpperCase();if(!/^[A-Z]{3}$/.test(currency)){toast('Enter a valid 3-letter currency code.');return}const {error}=await supabase.from('products').insert({name,slug,category:f.get('category'),description:f.get('description')||null,price:f.get('price')?Number(f.get('price')):null,currency,stock_quantity:Number(f.get('stock')),image_url:f.get('image')||null});if(error){toast(error.message);return}e.currentTarget.reset();toast('Product saved.');await loadProducts();renderAdmin()});
$('#adminSupport').addEventListener('change',async e=>{const id=e.target.dataset.supportStatus;if(!id)return;const next=e.target.value;e.target.disabled=true;const {error}=await supabase.from('support_messages').update({status:next}).eq('id',id);if(error){toast('Ticket status was not updated: '+error.message);await renderAdmin()}else{toast('Support ticket marked '+next.replaceAll('_',' '));await renderAdmin()} });
$('#adminSupport').addEventListener('click',async e=>{const btn=e.target.closest('[data-support-reply]');if(!btn||!isAdmin())return;const id=btn.dataset.supportReply,field=$('#adminSupport').querySelector('[data-support-response="'+id+'"]'),response=field?.value.trim();if(!response){toast('Write a response before saving.');field?.focus();return}btn.disabled=true;btn.textContent='Saving…';const {error}=await supabase.from('support_messages').update({admin_response:response}).eq('id',id);if(error){toast('Response could not be saved: '+error.message);btn.disabled=false;btn.textContent='Save response';return}toast('Customer response saved.');await renderAdmin();await loadCustomerSupportHistory()});
$('#adminProducts').addEventListener('change',async e=>{
 const activeId=e.target.dataset.active,stockId=e.target.dataset.stock;
 if(activeId){const {error}=await supabase.from('products').update({is_active:e.target.checked}).eq('id',activeId);if(error)toast('Catalogue update failed: '+error.message);else{toast('Catalogue visibility updated.');await loadProducts();await renderAdmin()}return}
 if(stockId){const qty=Number(e.target.value);if(!Number.isInteger(qty)||qty<0){toast('Enter a valid non-negative whole-number stock quantity.');await renderAdminProducts();return}e.target.disabled=true;const {error}=await supabase.from('products').update({stock_quantity:qty}).eq('id',stockId);if(error){toast('Stock update failed: '+error.message)}else{toast('Stock quantity updated.');await loadProducts()}await renderAdminProducts()}
});
$('#adminOrders').addEventListener('change',async e=>{const orderId=e.target.dataset.order,paymentId=e.target.dataset.payment,reviewId=e.target.dataset.review;if(!orderId&&!paymentId&&!reviewId)return;const value=e.target.value;e.target.disabled=true;try{if(orderId){const {error}=await supabase.rpc('update_marketplace_order_status',{p_order_id:orderId,p_status:value});if(error)throw error;toast('Fulfilment status updated.')}else if(reviewId){const now=new Date().toISOString(),payload={review_status:value,reviewed_by:user.id,reviewed_at:now};if(value==='approved'){payload.approved_by=user.id;payload.approved_at=now}else{payload.approved_by=null;payload.approved_at=null}const {error}=await supabase.from('orders').update(payload).eq('id',reviewId);if(error)throw error;toast('Order review status saved as '+(value==='pending_review'?'Pending review':value)+'.')}else{const {error}=await supabase.from('orders').update({payment_status:value}).eq('id',paymentId);if(error)throw error;toast('Payment status updated.')}await renderAdmin()}catch(err){toast((orderId?'Fulfilment':reviewId?'Review':'Payment')+' status was not updated: '+err.message);await renderAdmin()}finally{e.target.disabled=false}});


const deliveryStatuses=['pending_confirmation','address_review','zone_unavailable','ready_for_dispatch','dispatched','in_transit','delivered','delivery_failed','collected','cancelled'];
function clearDeliveryZoneForm(){const form=$('#deliveryZoneForm');form.reset();form.elements.id.value='';form.elements.country_code.value='NG';form.elements.currency.value='NGN';form.elements.delivery_fee.value='0';form.elements.is_active.checked=true;$('#deliveryZoneSave').textContent='Save delivery zone'}
async function loadDeliveryZonesAdmin(){
 if(!isAdmin())return;
 const box=$('#deliveryZonesAdmin');box.textContent='Loading delivery zones…';
 const {data,error}=await supabase.from('delivery_zones').select('id,zone_name,country_code,country_name,region,city,postal_code_prefix,currency,delivery_fee,estimated_min_days,estimated_max_days,is_active,service_status').order('country_name').order('zone_name');
 if(error){box.textContent='Could not load zones: '+error.message;return}
 box.innerHTML=(data||[]).map(z=>'<article class="admin-row"><b>'+esc(z.zone_name)+'</b> · '+esc(z.country_name)+' ('+esc(z.country_code)+')<br><span class="muted">'+esc([z.region,z.city,z.postal_code_prefix?'Postal '+z.postal_code_prefix:''].filter(Boolean).join(' · ')||'Country-wide')+'</span><br>'+esc(z.currency)+' '+esc(z.delivery_fee)+' · '+esc(z.service_status)+' · '+(z.is_active?'Active':'Inactive')+'<br><span class="muted">Estimated: '+(z.estimated_min_days??'—')+'–'+(z.estimated_max_days??'—')+' days</span><br><button class="btn light small" type="button" data-zone-edit="'+z.id+'">Edit</button> <button class="btn light small" type="button" data-zone-toggle="'+z.id+'" data-active="'+(!z.is_active)+'">'+(z.is_active?'Deactivate':'Activate')+'</button></article>').join('')||'<p class="muted">No delivery zones configured. Add a verified zone above.</p>';
}
async function loadDeliveryQuoteAdmin(){
 if(!isAdmin())return;
 const box=$('#deliveryQuoteQueue');if(!box)return;box.textContent='Loading orders awaiting quotes…';
 const {data,error}=await supabase.from('orders').select('id,order_number,customer_name,phone,delivery_address,delivery_city,delivery_region,delivery_country_code,subtotal,delivery_fee,total,currency,payment_status,created_at').eq('fulfilment_method','delivery').neq('payment_status','paid').is('delivery_quote_confirmed_at',null).order('created_at',{ascending:false}).limit(50);
 if(error){box.textContent='Could not load delivery quote queue: '+error.message;return}
 const rows=data||[];
 box.innerHTML=rows.map(o=>'<article class="admin-row"><b>'+esc(o.order_number)+'</b> · '+esc(o.customer_name||'Customer')+'<br><span class="muted">'+esc(o.phone||'')+' · '+esc([o.delivery_city,o.delivery_region,o.delivery_country_code].filter(Boolean).join(', ')||o.delivery_address||'Destination pending')+'</span><br><span class="muted">Items: '+esc(o.currency)+' '+esc(o.subtotal)+' · Current total: '+esc(o.currency)+' '+esc(o.total)+'</span><form class="delivery-quote-form" data-quote-order="'+o.id+'" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><label style="flex:1;min-width:150px">Confirmed delivery fee <input name="delivery_fee" type="number" min="0" step="0.01" required style="width:100%;padding:10px;border:1px solid var(--line);border-radius:8px"></label><button class="btn" type="submit">Confirm fee &amp; enable payment</button><button class="btn light" type="button" data-quote-unavailable="'+o.id+'">Mark unavailable</button></form></article>').join('')||'<p class="muted">No unpaid delivery orders are waiting for a quote.</p>';
}
async function submitDeliveryQuote(orderId,action,fee){
 const {data:{session}}=await supabase.auth.getSession();if(!session?.access_token){toast('Please sign in again.');return}
 const response=await fetch(SUPABASE_URL+'/functions/v1/confirm-delivery-quote',{method:'POST',headers:{'Content-Type':'application/json',apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token},body:JSON.stringify({order_id:orderId,action,delivery_fee:fee})});
 const result=await response.json();if(!response.ok)throw new Error(result.error||'Delivery quote update failed');
 toast(action==='unavailable'?'Order marked as unavailable for delivery.':'Delivery fee confirmed. Customer can now pay the updated total.');
 await loadDeliveryQuoteAdmin();await loadDispatchAdmin();await renderAdmin();
}
$('#deliveryQuoteQueue').addEventListener('submit',async e=>{
 const form=e.target.closest('.delivery-quote-form');if(!form)return;e.preventDefault();if(!isAdmin())return;
 const fee=Number(new FormData(form).get('delivery_fee'));if(!Number.isFinite(fee)||fee<0){toast('Enter a valid delivery fee.');return}
 const btn=form.querySelector('button[type="submit"]');btn.disabled=true;try{await submitDeliveryQuote(form.dataset.quoteOrder,'confirm',fee)}catch(err){toast(err.message)}finally{btn.disabled=false}
});
$('#deliveryQuoteQueue').addEventListener('click',async e=>{
 const btn=e.target.closest('[data-quote-unavailable]');if(!btn||!isAdmin())return;
 if(!confirm('Mark this order as unavailable for delivery?'))return;btn.disabled=true;
 try{await submitDeliveryQuote(btn.dataset.quoteUnavailable,'unavailable')}catch(err){toast(err.message)}finally{btn.disabled=false}
});
async function loadDispatchAdmin(){
 if(!isAdmin())return;
 await loadDeliveryQuoteAdmin();
 const box=$('#dispatchOrders'),select=$('#dispatchOrderSelect');box.textContent='Loading orders…';
 const {data,error}=await supabase.from('orders').select('id,order_number,customer_name,phone,delivery_address,delivery_city,delivery_region,delivery_country_code,fulfilment_method,delivery_status,tracking_reference,estimated_delivery_date,created_at').order('created_at',{ascending:false}).limit(100);
 if(error){box.textContent='Could not load orders: '+error.message;return}
 const rows=data||[];
 select.innerHTML='<option value="">Choose an order</option>'+rows.map(o=>'<option value="'+o.id+'">'+esc(o.order_number)+' — '+esc(o.customer_name||'Customer')+'</option>').join('');
 box.innerHTML=rows.map(o=>'<article class="admin-row"><b>'+esc(o.order_number)+'</b> · '+esc(o.customer_name||'Customer')+'<br><span class="muted">'+esc(o.phone||'')+' · '+esc([o.delivery_city,o.delivery_region,o.delivery_country_code].filter(Boolean).join(', ')||o.delivery_address||'Destination pending')+'</span><br><span class="pill">'+esc(o.delivery_status||'pending_confirmation')+'</span> · '+esc(o.tracking_reference||'No tracking reference')+'<br><span class="muted">Method: '+esc(o.fulfilment_method||'delivery')+' · ETA: '+esc(o.estimated_delivery_date||'Not set')+'</span></article>').join('')||'<p class="muted">No orders available.</p>';
}
$('#deliveryZoneForm').addEventListener('submit',async e=>{
 e.preventDefault();if(!isAdmin())return;const f=new FormData(e.currentTarget),id=String(f.get('id')||'').trim();
 const payload={zone_name:String(f.get('zone_name')||'').trim(),country_name:String(f.get('country_name')||'').trim(),country_code:String(f.get('country_code')||'').trim().toUpperCase(),region:String(f.get('region')||'').trim()||null,city:String(f.get('city')||'').trim()||null,postal_code_prefix:String(f.get('postal_code_prefix')||'').trim()||null,currency:String(f.get('currency')||'').trim().toUpperCase(),delivery_fee:Number(f.get('delivery_fee')),estimated_min_days:f.get('estimated_min_days')===''?null:Number(f.get('estimated_min_days')),estimated_max_days:f.get('estimated_max_days')===''?null:Number(f.get('estimated_max_days')),service_status:String(f.get('service_status')),is_active:f.get('is_active')==='on'};
 if(!/^[A-Z]{2}$/.test(payload.country_code)||!/^[A-Z]{3}$/.test(payload.currency)||!Number.isFinite(payload.delivery_fee)||payload.delivery_fee<0||[payload.estimated_min_days,payload.estimated_max_days].some(n=>n!==null&&(!Number.isInteger(n)||n<0))||(payload.estimated_min_days!==null&&payload.estimated_max_days!==null&&payload.estimated_max_days<payload.estimated_min_days)){toast('Check country, currency, fee and delivery day values.');return}
 const btn=$('#deliveryZoneSave');btn.disabled=true;try{const query=id?supabase.from('delivery_zones').update(payload).eq('id',id):supabase.from('delivery_zones').insert(payload);const {error}=await query;if(error)throw error;toast('Delivery zone saved.');clearDeliveryZoneForm();await loadDeliveryZonesAdmin()}catch(err){toast('Delivery zone was not saved: '+err.message)}finally{btn.disabled=false}
});
$('#deliveryZoneCancel').addEventListener('click',clearDeliveryZoneForm);
$('#deliveryZonesAdmin').addEventListener('click',async e=>{
 if(!isAdmin())return;const edit=e.target.closest('[data-zone-edit]'),toggle=e.target.closest('[data-zone-toggle]');if(!edit&&!toggle)return;
 if(edit){const {data,error}=await supabase.from('delivery_zones').select('*').eq('id',edit.dataset.zoneEdit).single();if(error){toast(error.message);return}const form=$('#deliveryZoneForm');Object.entries(data).forEach(([k,v])=>{if(form.elements[k]){if(form.elements[k].type==='checkbox')form.elements[k].checked=!!v;else form.elements[k].value=v??''}});$('#deliveryZoneSave').textContent='Update delivery zone';form.scrollIntoView({behavior:'smooth',block:'start'});return}
 const {error}=await supabase.from('delivery_zones').update({is_active:toggle.dataset.active==='true'}).eq('id',toggle.dataset.zoneToggle);if(error)toast('Zone status was not changed: '+error.message);else{toast('Delivery zone status updated.');await loadDeliveryZonesAdmin()}
});
$('#dispatchForm').addEventListener('submit',async e=>{
 e.preventDefault();if(!isAdmin())return;const form=e.currentTarget,f=new FormData(form),orderId=String(f.get('order_id')||''),status=String(f.get('delivery_status')||''),description=String(f.get('description')||'').trim();if(!orderId||!deliveryStatuses.includes(status)||!description){toast('Choose an order, status and update description.');return}
 const tracking_reference=String(f.get('tracking_reference')||'').trim()||null,estimated_delivery_date=String(f.get('estimated_delivery_date')||'').trim()||null,location=String(f.get('location')||'').trim()||null;
 const btn=$('#dispatchSave');btn.disabled=true;try{
  const update={delivery_status:status,tracking_reference,estimated_delivery_date};if(['dispatched','in_transit','delivered'].includes(status))update.shipped_at=new Date().toISOString();if(status==='delivered')update.delivered_at=new Date().toISOString();
  const {error:updateError}=await supabase.from('orders').update(update).eq('id',orderId);if(updateError)throw updateError;
  const {error:eventError}=await supabase.from('order_fulfilment_events').insert({order_id:orderId,status,description,location,tracking_reference,created_by:user.id});if(eventError)throw eventError;
  toast('Tracking update published.');form.reset();await loadDispatchAdmin();await loadCustomerOrders()
 }catch(err){toast('Dispatch update encountered an error: '+err.message+'. Check the order status before retrying.')}finally{btn.disabled=false}
});
async function loadStage6Finance(){
 if(!isAdmin())return;
 const results=await Promise.all([
  supabase.from('delivery_partners').select('id,name,payout_currency,rate_basis,agreed_rate,payment_terms_note').order('name'),
  supabase.from('delivery_partner_earnings').select('id,delivery_partner_id,shipment_id,net_amount,status,created_at').order('created_at',{ascending:false}).limit(100),
  supabase.from('delivery_partner_settlements').select('id,delivery_partner_id,amount,status,payout_method,payout_details,payout_reference,requested_at').order('requested_at',{ascending:false}).limit(100),
  supabase.from('order_shipments').select('id,tracking_reference,orders(order_number)').eq('status','delivered').not('delivery_partner_id','is',null)
 ]);
 const partners=results[0].data||[],earnings=results[1].data||[],settlements=results[2].data||[],delivered=results[3].data||[];
 const terms=$('#stage6PartnerTerms');
 if(terms)terms.innerHTML=partners.map(p=>'<form class="stage6TermsForm admin-row" data-partner="'+p.id+'"><b>'+esc(p.name)+'</b><div class="admin-grid"><div class="field"><label>Payment basis</label><select name="rate_basis"><option value="manual" '+(p.rate_basis==='manual'?'selected':'')+'>Manual entry</option><option value="per_delivery" '+(p.rate_basis==='per_delivery'?'selected':'')+'>Agreed amount per delivery</option></select></div><div class="field"><label>Agreed amount</label><input name="agreed_rate" type="number" min="0" step="0.01" value="'+(p.agreed_rate==null?'':p.agreed_rate)+'" placeholder="No preset amount"></div><div class="field"><label>Currency</label><input name="currency" maxlength="3" value="'+esc(p.payout_currency||'NGN')+'"></div><div class="field wide"><label>Negotiated terms</label><input name="terms_note" maxlength="1000" value="'+esc(p.payment_terms_note||'')+'"></div><button class="btn small" type="submit">Save terms</button></div></form>').join('')||'<p class="muted">No partners registered.</p>';
 const sel=$('#stage6EarningShipment');
 if(sel)sel.innerHTML='<option value="">Choose delivered shipment</option>'+delivered.filter(x=>!earnings.some(y=>y.shipment_id===x.id)).map(x=>'<option value="'+x.id+'">'+esc(x.orders?.order_number||'Order')+' · '+esc(x.tracking_reference||x.id)+'</option>').join('');
 const list=$('#stage6SettlementList');
 if(list)list.innerHTML=settlements.map(x=>{const p=partners.find(y=>y.id===x.delivery_partner_id);return '<article class="admin-row"><b>'+esc(p?.name||'Partner')+'</b> · '+esc(x.amount)+' '+esc(p?.payout_currency||'')+'<br><span class="pill">'+esc(x.status)+'</span> · '+esc(x.payout_method||'')+'<p class="muted">'+esc(JSON.stringify(x.payout_details||{}))+'</p>'+(x.status==='requested'?'<button class="btn small" data-s6-decision="approve" data-id="'+x.id+'">Approve</button> <button class="btn light small" data-s6-decision="reject" data-id="'+x.id+'">Reject</button>':'')+(x.status==='approved'?'<form class="stage6PayForm" data-id="'+x.id+'"><input name="reference" placeholder="Payment reference (optional)"><button class="btn small" type="submit">Record payment</button></form>':'')+'</article>'}).join('')||'<p class="muted">No settlement requests.</p>';
}
async function loadStage4Logistics(){if(!isAdmin())return;const [partners,orders,shipments]=await Promise.all([supabase.from('delivery_partners').select('id,name,service_type,phone,coverage_city,coverage_region,is_active').order('name'),supabase.from('orders').select('id,order_number,customer_name,payment_status,fulfilment_method,delivery_region,delivery_city,delivery_status').order('created_at',{ascending:false}).limit(100),supabase.from('order_shipments').select('id,order_id,tracking_reference,status,created_at,delivery_partner_id').order('created_at',{ascending:false}).limit(100)]);const ps=partners.data||[],os=orders.data||[],ss=shipments.data||[];$('#stage4PartnerList').innerHTML=partners.error?esc(partners.error.message):ps.map(p=>'<article class="admin-row"><b>'+esc(p.name)+'</b> · '+esc(p.service_type)+'<br><span class="muted">'+esc([p.phone,p.coverage_city,p.coverage_region].filter(Boolean).join(' · '))+'</span> <span class="pill">'+(p.is_active?'Active':'Inactive')+'</span></article>').join('')||'<p class="muted">No delivery partners added yet.</p>';$('#stage4PartnerSelect').innerHTML='<option value="">Unassigned / Iyanda handling</option>'+ps.filter(p=>p.is_active).map(p=>'<option value="'+p.id+'">'+esc(p.name)+' · '+esc(p.service_type)+'</option>').join('');$('#stage4OrderSelect').innerHTML='<option value="">Choose a paid delivery order</option>'+os.filter(o=>o.fulfilment_method==='delivery'&&o.payment_status==='paid').map(o=>'<option value="'+o.id+'">'+esc(o.order_number)+' — '+esc(o.customer_name||'Customer')+' · '+esc([o.delivery_city,o.delivery_region].filter(Boolean).join(', '))+'</option>').join('');$('#stage4ShipmentList').innerHTML=shipments.error?esc(shipments.error.message):ss.map(x=>{const o=os.find(z=>z.id===x.order_id),p=ps.find(z=>z.id===x.delivery_partner_id);return '<article class="admin-row"><b>'+esc(o?.order_number||'Order')+'</b> · '+esc(p?.name||'Iyanda handling')+'<br><span class="pill">'+esc(x.status)+'</span> · '+esc(x.tracking_reference||'No tracking reference')+'</article>'}).join('')||'<p class="muted">No shipments created yet.</p>'};await loadStage6Finance()

document.addEventListener('submit',async e=>{
 const f=e.target.closest('.stage6TermsForm');
 if(f){e.preventDefault();if(!isAdmin())return;const v=Object.fromEntries(new FormData(f));try{const {error}=await supabase.rpc('admin_set_delivery_partner_terms',{p_partner_id:f.dataset.partner,p_rate_basis:v.rate_basis,p_agreed_rate:v.agreed_rate?Number(v.agreed_rate):null,p_currency:v.currency.toUpperCase(),p_terms_note:v.terms_note||null});if(error)throw error;toast('Partner terms saved.')}catch(err){toast('Could not save terms: '+err.message)}}
 const earning=e.target.closest('#stage6EarningForm');
 if(earning){e.preventDefault();if(!isAdmin())return;const v=Object.fromEntries(new FormData(earning));try{const {error}=await supabase.rpc('admin_record_delivery_earning',{p_shipment_id:v.shipment_id,p_gross_amount:Number(v.gross_amount),p_adjustment_amount:Number(v.adjustment_amount||0),p_admin_note:v.admin_note||null});if(error)throw error;toast('Delivery earning recorded.');earning.reset();await loadStage6Finance()}catch(err){toast('Could not record earning: '+err.message)}}
 const pay=e.target.closest('.stage6PayForm');
 if(pay){e.preventDefault();try{const {error}=await supabase.rpc('admin_process_delivery_settlement',{p_settlement_id:pay.dataset.id,p_decision:'pay',p_payout_reference:new FormData(pay).get('reference')||null,p_admin_note:null});if(error)throw error;toast('Payment recorded.');await loadStage6Finance()}catch(err){toast('Payment failed: '+err.message)}}
 const partnerForm=e.target.closest('#partnerSettlementForm');
 if(partnerForm){e.preventDefault();if(!user)return;const v=Object.fromEntries(new FormData(partnerForm));try{const {error}=await supabase.rpc('partner_request_delivery_settlement',{p_payout_method:v.payout_method,p_payout_details:{details:v.payout_details}});if(error)throw error;toast('Settlement request submitted.');partnerForm.reset();await loadDeliveryPartnerPortal()}catch(err){toast('Settlement request failed: '+err.message)}}
});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-s6-decision]');if(!b)return;if(!isAdmin())return;try{const {error}=await supabase.rpc('admin_process_delivery_settlement',{p_settlement_id:b.dataset.id,p_decision:b.dataset.s6Decision,p_payout_reference:null,p_admin_note:null});if(error)throw error;toast('Settlement updated.');await loadStage6Finance()}catch(err){toast('Settlement update failed: '+err.message)}});
$('#stage4PartnerForm').addEventListener('submit',async e=>{e.preventDefault();if(!isAdmin())return;const v=Object.fromEntries(new FormData(e.currentTarget).entries()),b=$('#stage4PartnerSave');b.disabled=true;try{const {error}=await supabase.rpc('admin_create_delivery_partner',{p_name:v.name,p_service_type:v.service_type,p_contact_name:v.contact_name||null,p_phone:v.phone||null,p_email:v.email||null,p_country_code:'NG',p_region:v.region||null,p_city:v.city||null,p_tracking_url_template:v.tracking_url_template||null});if(error)throw error;e.currentTarget.reset();toast('Delivery partner added.');await loadStage4Logistics()}catch(err){toast('Partner not saved: '+err.message)}finally{b.disabled=false}});
document.addEventListener('click',async e=>{const b=e.target.closest('#stage6AutoMatch');if(!b)return;if(!isAdmin())return;const orderId=$('#stage4OrderSelect')?.value;if(!orderId){toast('Choose a paid delivery order first.');return}b.disabled=true;try{const {data,error}=await supabase.rpc('admin_auto_assign_order_shipment',{p_order_id:orderId,p_dispatch_notes:'Automatically matched to the most specific active delivery partner'});if(error)throw error;toast('Partner matched and shipment assigned.');await loadStage4Logistics();await loadDispatchAdmin();await loadCustomerOrders()}catch(err){toast('Automatic matching unavailable: '+err.message)}finally{b.disabled=false}});
$('#stage4ShipmentForm').addEventListener('submit',async e=>{e.preventDefault();if(!isAdmin())return;const v=Object.fromEntries(new FormData(e.currentTarget).entries()),b=$('#stage4ShipmentSave');b.disabled=true;try{const {data:id,error}=await supabase.rpc('admin_assign_order_shipment',{p_order_id:v.order_id,p_partner_id:v.partner_id||null,p_tracking_reference:v.tracking_reference||null,p_tracking_url:v.tracking_url||null,p_dispatch_notes:null});if(error)throw error;const {error:ue}=await supabase.rpc('admin_update_shipment_status',{p_shipment_id:id,p_status:v.status,p_description:v.description,p_location:v.location||null});if(ue)throw ue;toast('Shipment tracking updated.');e.currentTarget.reset();await loadStage4Logistics();await loadDispatchAdmin();await loadCustomerOrders()}catch(err){toast('Shipment update failed: '+err.message)}finally{b.disabled=false}});
let dailyTab='tasks',dailyRows=[],dailyReminderSeen=new Set();
function dailyDate(v){return v?new Date(v).toLocaleString('en-NG',{dateStyle:'medium',timeStyle:'short'}):'No date set'}
function dailyTabSet(tab){dailyTab=tab;document.querySelectorAll('[data-daily-tab]').forEach(b=>b.classList.toggle('active',b.dataset.dailyTab===tab));$('#dailyFormHeading').textContent=tab==='meetings'?'Add meeting notes':'Add a task';$('#dailyTaskForm [name=category]').value=tab==='meetings'?'meeting':'task';renderDailyList()}
async function loadDailyTasks(){if(!user){$('#dailySignIn').classList.remove('hidden');$('#dailyWorkspace').classList.add('hidden');return}$('#dailySignIn').classList.add('hidden');$('#dailyWorkspace').classList.remove('hidden');const {data,error}=await supabase.from('iyanda_tasks').select('id,title,description,status,priority,due_at,reminder_at,completed_at,created_at,category').eq('user_id',user.id).order('due_at',{ascending:true,nullsFirst:false}).limit(200);if(error){toast('Daily Life could not load: '+error.message);return}dailyRows=data||[];const open=dailyRows.filter(x=>!['completed','cancelled'].includes(x.status));const today=new Date().toDateString();$('#dailyOpenCount').textContent=open.length;$('#dailyTodayCount').textContent=open.filter(x=>x.due_at&&new Date(x.due_at).toDateString()===today).length;$('#dailyDoneCount').textContent=dailyRows.filter(x=>x.status==='completed').length;renderDailyList();checkDailyReminders()}
function renderDailyList(){let rows=dailyRows.filter(x=>dailyTab==='meetings'?x.category==='meeting':x.category!=='meeting');if(dailyTab==='today')rows=rows.filter(x=>!['completed','cancelled'].includes(x.status)&&(!x.due_at||new Date(x.due_at)<=new Date(new Date().setHours(23,59,59,999))));if(dailyTab==='calendar')rows=rows.filter(x=>x.due_at);if(dailyTab==='meetings')rows=dailyRows.filter(x=>x.category==='meeting');if(dailyTab==='tasks')rows=rows.filter(x=>!['completed','cancelled'].includes(x.status));rows.sort((a,b)=>(a.due_at?new Date(a.due_at).getTime():Infinity)-(b.due_at?new Date(b.due_at).getTime():Infinity));$('#dailyList').innerHTML=rows.length?rows.map(t=>'<article class="daily-item"><div class="daily-item-top"><div><h4>'+esc(t.title)+'</h4><div class="daily-meta"><span class="pill">'+esc(t.priority)+'</span><span>'+esc(t.category==='meeting'?'Meeting':'Task')+'</span><span>'+esc(t.status.replace('_',' '))+'</span></div></div><button class="iconbtn" type="button" data-daily-delete="'+t.id+'" aria-label="Delete">✕</button></div>'+(t.description?'<p>'+esc(t.description)+'</p>':'')+'<div class="daily-meta"><span>Due: '+esc(dailyDate(t.due_at))+'</span><span>Reminder: '+esc(dailyDate(t.reminder_at))+'</span></div><div class="daily-actions"><select data-daily-status="'+t.id+'" aria-label="Task status">'+[['todo','To do'],['in_progress','In progress'],['completed','Completed'],['cancelled','Cancelled']].map(([v,l])=>'<option value="'+v+'" '+(v===t.status?'selected':'')+'>'+l+'</option>').join('')+'</select>'+(t.category==='meeting'?'<button class="btn light small" type="button" data-daily-summarize="'+t.id+'">Summarise with AI</button>':'')+'</div></article>').join(''):'<div class="daily-empty">Nothing here yet. Add a task or meeting note to get started.</div>'}
$('#dailySignInBtn').addEventListener('click',openAuth);$('#dailyRefresh').addEventListener('click',loadDailyTasks);$('#dailyTabs').addEventListener('click',e=>{const b=e.target.closest('[data-daily-tab]');if(b)dailyTabSet(b.dataset.dailyTab)});
$('#dailyTaskForm').addEventListener('submit',async e=>{e.preventDefault();if(!user){openAuth();return}const f=new FormData(e.currentTarget),payload={user_id:user.id,title:String(f.get('title')).trim(),description:String(f.get('description')||''),category:f.get('category'),priority:f.get('priority'),due_at:f.get('due_at')?new Date(f.get('due_at')).toISOString():null,reminder_at:f.get('reminder_at')?new Date(f.get('reminder_at')).toISOString():null};const b=$('#dailySaveBtn');b.disabled=true;b.textContent='Saving…';const {error}=await supabase.from('iyanda_tasks').insert(payload);b.disabled=false;b.textContent='Save task';if(error){toast('Could not save: '+error.message);return}e.currentTarget.reset();dailyTabSet(payload.category==='meeting'?'meetings':'tasks');await loadDailyTasks();toast(payload.category==='meeting'?'Meeting notes saved.':'Task saved.')});
$('#dailyList').addEventListener('change',async e=>{const id=e.target.dataset.dailyStatus;if(!id)return;const status=e.target.value;const {error}=await supabase.from('iyanda_tasks').update({status,completed_at:status==='completed'?new Date().toISOString():null,updated_at:new Date().toISOString()}).eq('id',id).eq('user_id',user.id);if(error)toast(error.message);else{toast('Task updated.');await loadDailyTasks()}});
$('#dailyList').addEventListener('click',async e=>{const del=e.target.closest('[data-daily-delete]');if(del){if(!confirm('Delete this item permanently?'))return;const {error}=await supabase.from('iyanda_tasks').delete().eq('id',del.dataset.dailyDelete).eq('user_id',user.id);if(error)toast(error.message);else{toast('Item deleted.');await loadDailyTasks()}return}const sum=e.target.closest('[data-daily-summarize]');if(sum){const t=dailyRows.find(x=>x.id===sum.dataset.dailySummarize);if(!t)return;sum.disabled=true;sum.textContent='Summarising…';try{let cid=conversationId;if(!cid){const {data,error}=await supabase.from('ai_conversations').insert({user_id:user.id,title:'Meeting summary'}).select('id').single();if(error)throw error;cid=data.id;conversationId=cid}const message='Summarise these meeting notes. List decisions, action items, owners and deadlines only when stated; do not invent details.\n\n'+t.title+'\n'+t.description;const {error:saveError}=await supabase.from('ai_messages').insert({conversation_id:cid,user_id:user.id,role:'user',content:message});if(saveError)throw saveError;const {data:{session:s}}=await supabase.auth.getSession();const response=await fetch(SUPABASE_URL+'/functions/v1/iyanda-ai',{method:'POST',headers:{'Content-Type':'application/json',apikey:SUPABASE_KEY,Authorization:'Bearer '+s.access_token},body:JSON.stringify({conversation_id:cid,message})});const result=await response.json();if(!response.ok)throw new Error(result.error||'AI summary failed');const {error:updateError}=await supabase.from('iyanda_tasks').update({description:t.description+'\n\nAI SUMMARY\n'+result.answer,updated_at:new Date().toISOString()}).eq('id',t.id).eq('user_id',user.id);if(updateError)throw updateError;await loadDailyTasks();toast('Meeting summary saved to your notes.')}catch(err){toast(err.message||'Could not summarise notes.')}finally{sum.disabled=false;sum.textContent='Summarise with AI'}}});
$('#enableTaskAlerts').addEventListener('click',async()=>{if(!('Notification'in window)){toast('Notifications are not supported in this browser.');return}const p=await Notification.requestPermission();toast(p==='granted'?'Reminders enabled while Iyanda is open.':'Notification permission was not granted.')});
function checkDailyReminders(){if(!user)return;const now=Date.now();dailyRows.filter(t=>t.reminder_at&&t.status!=='completed'&&t.status!=='cancelled'&&new Date(t.reminder_at).getTime()<=now&&!dailyReminderSeen.has(t.id)).forEach(t=>{dailyReminderSeen.add(t.id);toast('Reminder: '+t.title);if('Notification'in window&&Notification.permission==='granted')new Notification('Iyanda reminder',{body:t.title})})}
setInterval(checkDailyReminders,60000);


/* Iyanda My Workspace */
let workspaceFiles=[],workspaceSelected=null,workspaceLastAnswer='';
function workspaceSize(n){return n<1024*1024?(n/1024).toFixed(0)+' KB':(n/1024/1024).toFixed(1)+' MB'}
function workspaceExt(n){return (n.split('.').pop()||'').toLowerCase()}
async function workspaceExtract(file){
 const ext=workspaceExt(file.name);
 if(ext==='txt'||ext==='csv')return await file.text();
 if(ext==='pdf'){const pdfjs=await import('https://esm.sh/pdfjs-dist@4.4.168/legacy/build/pdf.mjs');const pdf=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise;let out=[];for(let p=1;p<=Math.min(pdf.numPages,80);p++){const page=await pdf.getPage(p);const c=await page.getTextContent();out.push(c.items.map(x=>x.str).join(' '))}return out.join('\n\n')}
 if(ext==='docx'){const mammoth=await import('https://esm.sh/mammoth@1.8.0');const r=await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});return r.value}
 if(ext==='xlsx'||ext==='xls'){const XLSX=await import('https://esm.sh/xlsx@0.18.5');const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});return wb.SheetNames.map(n=>'SHEET: '+n+'\n'+XLSX.utils.sheet_to_csv(wb.Sheets[n])).join('\n\n')}
 if(ext==='doc')return '';
 return '';
}
async function workspaceLoad(){if(!user){$('#workspaceSignIn').classList.remove('hidden');$('#workspaceMain').classList.add('hidden');return}$('#workspaceSignIn').classList.add('hidden');$('#workspaceMain').classList.remove('hidden');const {data,error}=await supabase.from('iyanda_workspace_files').select('id,file_name,mime_type,file_size,storage_path,ai_summary,created_at,source_provider').eq('user_id',user.id).order('created_at',{ascending:false}).limit(100);if(error){toast('Workspace could not load: '+error.message);return}workspaceFiles=data||[];workspaceRender()}
function workspaceRender(){$('#workspaceFiles').innerHTML=workspaceFiles.length?workspaceFiles.map(f=>'<div class="workspace-file"><div><b>'+esc(f.file_name)+'</b><small>'+workspaceSize(f.file_size)+' · '+new Date(f.created_at).toLocaleDateString()+(f.ai_summary?' · Summary saved':'')+'</small></div><div class="workspace-actions"><button class="btn light small" type="button" data-ws-select="'+f.id+'">Open</button><button class="btn light small" type="button" data-ws-download="'+f.id+'">Download</button><button class="iconbtn" type="button" data-ws-delete="'+f.id+'">Delete</button></div></div>').join(''):'<div class="daily-empty">No files yet. Upload your first document.</div>'}
$('#workspaceSignInBtn').addEventListener('click',openAuth);
$('#workspaceRefresh').addEventListener('click',workspaceLoad);
$('#workspaceUpload').addEventListener('change',async e=>{if(!user){openAuth();return}const files=[...e.target.files];for(const file of files){if(file.size>25*1024*1024){toast(file.name+' exceeds the 25 MB limit.');continue}const ext=workspaceExt(file.name);if(!['pdf','doc','docx','xls','xlsx','pptx','csv','txt'].includes(ext)){toast('Unsupported file: '+file.name);continue}toast('Preparing '+file.name+'…');let extracted='';try{extracted=await workspaceExtract(file)}catch(err){console.warn('Text extraction:',err);toast('Uploaded, but text extraction failed for '+file.name)}const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');const path=user.id+'/'+crypto.randomUUID()+'-'+safeName;const {error:upErr}=await supabase.storage.from('iyanda-workspace').upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});if(upErr){toast('Upload failed: '+upErr.message);continue}const {data,error}=await supabase.from('iyanda_workspace_files').insert({user_id:user.id,file_name:file.name,mime_type:file.type||'application/octet-stream',file_size:file.size,storage_path:path,extracted_text:extracted}).select('id').single();if(error){await supabase.storage.from('iyanda-workspace').remove([path]);toast('Could not save file record: '+error.message);continue}toast('Uploaded '+file.name)}e.target.value='';await workspaceLoad()});
$('#workspaceFiles').addEventListener('click',async e=>{const open=e.target.closest('[data-ws-select]');if(open){workspaceSelected=workspaceFiles.find(f=>f.id===open.dataset.wsSelect);if(!workspaceSelected)return;$('#workspaceSelected').innerHTML='<b>'+esc(workspaceSelected.file_name)+'</b><p class="muted">'+workspaceSize(workspaceSelected.file_size)+' · '+esc(workspaceSelected.mime_type)+'</p>'+(workspaceSelected.ai_summary?'<p>'+esc(workspaceSelected.ai_summary)+'</p>':'');$('#workspacePrompt').focus();return}const dl=e.target.closest('[data-ws-download]');if(dl){const f=workspaceFiles.find(x=>x.id===dl.dataset.wsDownload);if(!f)return;const {data,error}=await supabase.storage.from('iyanda-workspace').createSignedUrl(f.storage_path,60);if(error){toast(error.message);return}window.open(data.signedUrl,'_blank','noopener');return}const del=e.target.closest('[data-ws-delete]');if(del){if(!confirm('Permanently delete this file from your workspace?'))return;const f=workspaceFiles.find(x=>x.id===del.dataset.wsDelete);if(!f)return;const {error}=await supabase.storage.from('iyanda-workspace').remove([f.storage_path]);if(error){toast(error.message);return}const {error:de}=await supabase.from('iyanda_workspace_files').delete().eq('id',f.id).eq('user_id',user.id);if(de){toast(de.message);return}workspaceSelected=null;$('#workspaceSelected').textContent='Select a file from your workspace.';await workspaceLoad();toast('File deleted.')}});
$('#workspaceAnalyse').addEventListener('click',async()=>{if(!user){openAuth();return}if(!workspaceSelected){toast('Select a file first.');return}const f=workspaceSelected;const prompt=$('#workspacePrompt').value.trim()||'Summarise this document. Extract key facts, decisions, risks and action points. Do not invent missing details.';const {data:{session:s}}=await supabase.auth.getSession();if(!s){openAuth();return}const btn=$('#workspaceAnalyse');btn.disabled=true;btn.textContent='Analysing…';$('#workspaceAnswer').style.display='block';$('#workspaceAnswer').textContent='Iyanda AI is reading the extracted document text…';try{const {data,error}=await supabase.from('ai_conversations').insert({user_id:user.id,title:'Workspace: '+f.file_name.slice(0,80)}).select('id').single();if(error)throw error;const textContent=f.extracted_text||'No machine-readable text could be extracted. Ask the user to upload a text-based PDF, DOCX, XLSX, CSV or TXT version.';const message=prompt+'\n\nDOCUMENT: '+f.file_name+'\n\nDOCUMENT CONTENT (may be incomplete):\n'+textContent.slice(0,45000);const {error:me}=await supabase.from('ai_messages').insert({conversation_id:data.id,user_id:user.id,role:'user',content:message});if(me)throw me;const response=await fetch(SUPABASE_URL+'/functions/v1/iyanda-ai',{method:'POST',headers:{'Content-Type':'application/json',apikey:SUPABASE_KEY,Authorization:'Bearer '+s.access_token},body:JSON.stringify({conversation_id:data.id,message})});const result=await response.json();if(!response.ok)throw new Error(result.error||'AI analysis failed');workspaceLastAnswer=result.answer||result.reply||'';$('#workspaceAnswer').textContent=workspaceLastAnswer;$('#workspaceCreateText').value=workspaceLastAnswer;const {error:up}=await supabase.from('iyanda_workspace_files').update({ai_summary:workspaceLastAnswer.slice(0,12000),updated_at:new Date().toISOString()}).eq('id',f.id).eq('user_id',user.id);if(up)console.warn(up);await workspaceLoad();toast('Document analysis complete.')}catch(err){$('#workspaceAnswer').textContent='Could not analyse: '+err.message;toast(err.message)}finally{btn.disabled=false;btn.textContent='Analyse with Iyanda AI'}});
$('#workspaceSaveAnswer').addEventListener('click',async()=>{const value=$('#workspaceAnswer').textContent;if(!value){toast('There is no report to save yet.');return}$('#workspaceCreateText').value=value;await savedWorkSave('AI report: '+(workspaceSelected?.file_name||'Document'),value,'report',{source:'workspace'});workspaceDownload('Iyanda-AI-Report.txt',value,'text/plain;charset=utf-8')});
$('#workspaceSaveDraft').addEventListener('click',async()=>{const value=$('#workspaceCreateText').value.trim();if(!value){toast('Add some content before saving.');return}await savedWorkSave('Workspace draft',value,'document',{source:'workspace'})});
function workspaceDownload(name,content,type){const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
document.querySelector('.workspace-tools').addEventListener('click',async e=>{const b=e.target.closest('[data-workspace-export]');if(!b)return;const content=$('#workspaceCreateText').value.trim();if(!content){toast('Add some content first.');return}const kind=b.dataset.workspaceExport;const lines=content.split(/\r?\n/).filter(x=>x.trim());const base='Iyanda-Workspace-'+new Date().toISOString().slice(0,10);try{if(kind==='txt'){workspaceDownload(base+'.txt',content,'text/plain;charset=utf-8')}else if(kind==='csv'){const csv=lines.map(x=>x.split(',').map(v=>'"'+v.trim().replace(/"/g,'""')+'"').join(',')).join('\r\n');workspaceDownload(base+'.csv','Content\r\n'+csv,'text/csv;charset=utf-8')}else if(kind==='xlsx'){const XLSX=await import('https://esm.sh/xlsx@0.18.5');const wb=XLSX.utils.book_new();const ws=XLSX.utils.aoa_to_sheet([['Content'],...lines.map(x=>[x])]);XLSX.utils.book_append_sheet(wb,ws,'Iyanda Report');XLSX.writeFile(wb,base+'.xlsx')}else if(kind==='docx'){const {Document,Packer,Paragraph,HeadingLevel}=await import('https://esm.sh/docx@8.5.0');const doc=new Document({sections:[{children:lines.map((x,i)=>new Paragraph({text:x,heading:i===0?HeadingLevel.HEADING_1:undefined}))}]});const blob=await Packer.toBlob(doc);const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=base+'.docx';a.click();URL.revokeObjectURL(url)}else if(kind==='pptx'){const {default:pptxgen}=await import('https://esm.sh/pptxgenjs@3.12.0');const pptx=new pptxgen();pptx.layout='LAYOUT_WIDE';pptx.author='Iyanda One';pptx.subject='Iyanda Workspace presentation';for(let i=0;i<lines.length;i+=5){const slide=pptx.addSlide();slide.addText(i===0?'Iyanda Workspace': 'Key points',{x:.5,y:.3,w:12,h:.6,fontSize:26,bold:true,color:'123D2B'});slide.addText(lines.slice(i,i+5).map(x=>'• '+x).join('\n'),{x:.7,y:1.3,w:11.7,h:5.3,fontSize:19,breakLine:false,bullet:{indent:18}})}await pptx.writeFile({fileName:base+'.pptx'})}toast('Your file has been generated.')}catch(err){toast('Could not create file: '+err.message)}});


/* Iyanda Creative Studio */
let creativeTab='music',creativeLastText='',creativeMusicRows=[];
function creativeSwitch(tab){creativeTab=tab;document.querySelectorAll('[data-creative-tab]').forEach(b=>b.classList.toggle('active',b.dataset.creativeTab===tab));['music','writing','visual','video'].forEach(k=>$('#creative'+k[0].toUpperCase()+k.slice(1)+'Form').classList.toggle('hidden',k!==tab));$('#creativeResult').textContent=tab==='music'?'Describe a sound and generate an original track.':'Your '+(tab==='writing'?'creative writing':tab==='visual'?'image prompt':'video storyboard')+' will appear here.';creativeLastText=''}
async function creativeLoad(){if(!user){$('#creativeSignIn').classList.remove('hidden');$('#creativeMain').classList.add('hidden');return}$('#creativeSignIn').classList.add('hidden');$('#creativeMain').classList.remove('hidden');await creativeLoadMusic()}
async function creativeLoadMusic(){if(!user)return;const {data,error}=await supabase.from('music_generations').select('id,prompt,model,storage_path,mime_type,description,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(30);if(error){$('#creativeMusicLibrary').innerHTML='<div class="daily-empty">Music library unavailable: '+esc(error.message)+'</div>';return}creativeMusicRows=data||[];$('#creativeMusicLibrary').innerHTML=creativeMusicRows.length?creativeMusicRows.map(t=>'<div class="creative-track"><b>'+esc(t.prompt.slice(0,120))+'</b><small>'+esc(t.model)+' · '+new Date(t.created_at).toLocaleString()+'</small>'+(t.description?'<small>'+esc(t.description)+'</small>':'')+'<div class="workspace-actions" style="margin-top:8px"><button class="btn light small" data-creative-play="'+t.id+'" type="button">Play track</button><button class="btn light small" data-creative-delete="'+t.id+'" type="button">Delete</button></div><div id="creativeAudio_'+t.id+'"></div></div>').join(''):'<div class="daily-empty">No saved music yet. Create your first track above.</div>'}
$('#creativeSignInBtn').addEventListener('click',openAuth);
$('#creativeTabs').addEventListener('click',e=>{const b=e.target.closest('[data-creative-tab]');if(b)creativeSwitch(b.dataset.creativeTab)});
$('#creativeRefreshMusic').addEventListener('click',creativeLoadMusic);
async function creativeAI(type,prompt){if(!user){openAuth();throw new Error('Sign in first.')}let cid;const {data,error}=await supabase.from('ai_conversations').insert({user_id:user.id,title:'Creative Studio: '+type}).select('id').single();if(error)throw error;cid=data.id;const message='You are helping in Iyanda Creative Studio. Create original, polished material. Task: '+type+'. User brief: '+prompt+'. Follow copyright rules: do not imitate a living artist or reproduce copyrighted lyrics; offer an original work using broad genre traits.';const {error:me}=await supabase.from('ai_messages').insert({conversation_id:cid,user_id:user.id,role:'user',content:message});if(me)throw me;const {data:{session:s}}=await supabase.auth.getSession();const res=await fetch(SUPABASE_URL+'/functions/v1/iyanda-ai',{method:'POST',headers:{'Content-Type':'application/json',apikey:SUPABASE_KEY,Authorization:'Bearer '+s.access_token},body:JSON.stringify({conversation_id:cid,message})});const out=await res.json();if(!res.ok)throw new Error(out.error||'Creative AI request failed');return out.answer}
async function creativeRunAI(type,prompt,button){if(!prompt.trim()){toast('Please describe what you want to create.');return}button.disabled=true;const old=button.textContent;button.textContent='Creating…';$('#creativeResult').textContent='Iyanda AI is working on your creation…';try{creativeLastText=await creativeAI(type,prompt);$('#creativeResult').textContent=creativeLastText;$('#creativeSaveStatus').textContent='Creation ready. Use Copy or Download to keep it.'}catch(e){$('#creativeResult').textContent='Could not create this yet: '+e.message;toast(e.message)}finally{button.disabled=false;button.textContent=old}}
$('#creativeGenerateWriting').addEventListener('click',e=>creativeRunAI($('#creativeWritingType').value,$('#creativeWritingPrompt').value,e.currentTarget));
$('#creativeGenerateVisual').addEventListener('click',e=>creativeRunAI('Write a detailed image-generation prompt in the '+$('#creativeVisualStyle').value+' style. Include subject, environment, lighting, composition, colour palette, camera and negative prompt. Return only the usable prompt.',$('#creativeVisualPrompt').value,e.currentTarget));
$('#creativeGenerateVideo').addEventListener('click',e=>creativeRunAI('Create a production-ready short video storyboard for '+$('#creativeVideoFormat').value+'. Include duration, timed scenes, camera movement, on-screen text, voiceover, sound design and transitions.',$('#creativeVideoPrompt').value,e.currentTarget));

function creativeAudioPlayer(container,src,label){container.innerHTML='<b>🎵 '+esc(label)+'</b><p class="muted">Your original audio track is ready. Tap Play sound to listen.</p><audio controls preload="metadata" playsinline style="display:block;width:100%;min-width:0;margin:12px 0" src="'+src+'"></audio><div class="workspace-actions"><button type="button" class="btn" data-creative-play-sound>▶ Play sound</button><a class="btn light small" href="'+src+'" download="Iyanda-generated-music.mp3">Download audio</a></div>';const audio=container.querySelector('audio');container.querySelector('[data-creative-play-sound]').addEventListener('click',async()=>{try{await audio.play()}catch(err){toast('Playback blocked by your browser. Use the Play button on the audio player.')}});audio.addEventListener('error',()=>{toast('This audio file could not be decoded by your browser. Try downloading it.')})}
$('#creativeGenerateMusic').addEventListener('click',async e=>{const btn=e.currentTarget,prompt=$('#creativeMusicPrompt').value.trim();if(!prompt){toast('Describe the music first.');return}if(!user){openAuth();return}btn.disabled=true;btn.textContent='Generating music…';$('#creativeResult').textContent='Generating your original audio. Please wait…';try{const {data:{session:s}}=await supabase.auth.getSession();if(!s)throw new Error('Please sign in again.');const res=await fetch(SUPABASE_URL+'/functions/v1/iyanda-music',{method:'POST',headers:{'Content-Type':'application/json',apikey:SUPABASE_KEY,Authorization:'Bearer '+s.access_token},body:JSON.stringify({prompt,duration:$('#creativeMusicDuration').value,instrumental:$('#creativeInstrumental').checked})});const out=await res.json();if(!res.ok)throw new Error(out.error+(out.detail?' — '+out.detail:''));if(!out.audio_base64)throw new Error('The music service returned no audio data. Please try again.');let encoded=out.audio_base64;if(encoded.includes(','))encoded=encoded.split(',').pop();const raw=atob(encoded);const bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);const mime=out.mime_type||'audio/mpeg';const blob=new Blob([bytes],{type:mime});if(blob.size<1000)throw new Error('The generated audio file is unexpectedly small and cannot be played.');const ext=mime.includes('wav')?'wav':mime.includes('ogg')?'ogg':'mp3';const path=user.id+'/'+crypto.randomUUID()+'.'+ext;const {error:uploadError}=await supabase.storage.from('iyanda-music').upload(path,blob,{contentType:mime,upsert:false});if(uploadError)throw new Error('Audio was generated but could not be saved: '+uploadError.message);const {error:dbError}=await supabase.from('music_generations').insert({user_id:user.id,prompt,model:out.model,storage_path:path,mime_type:mime,description:out.description||null});if(dbError){await supabase.storage.from('iyanda-music').remove([path]);throw new Error('Audio was generated but library save failed: '+dbError.message)}const {data:signed,error:signedError}=await supabase.storage.from('iyanda-music').createSignedUrl(path,3600);if(signedError)throw new Error('Track saved, but the audio player link could not be created: '+signedError.message);creativeLastText=out.description||'Original music generated from: '+prompt;creativeAudioPlayer($('#creativeResult'),signed.signedUrl,prompt);$('#creativeSaveStatus').textContent='Audio file saved privately. Use Play sound or the audio controls to listen.';await creativeLoadMusic();toast('Your music has been generated. Tap Play sound to listen.')}catch(err){$('#creativeResult').textContent='Music generation failed: '+err.message;toast(err.message)}finally{btn.disabled=false;btn.textContent='Generate music'}});
$('#creativeMusicLibrary').addEventListener('click',async e=>{const play=e.target.closest('[data-creative-play]');if(play){const t=creativeMusicRows.find(x=>x.id===play.dataset.creativePlay);if(!t)return;const {data,error}=await supabase.storage.from('iyanda-music').createSignedUrl(t.storage_path,3600);if(error){toast(error.message);return}const target=$('#creativeAudio_'+t.id);target.innerHTML='<audio controls preload="metadata" playsinline style="display:block;width:100%;margin-top:8px" src="'+data.signedUrl+'"></audio><button type="button" class="btn small" data-creative-play-sound>▶ Play sound</button>';const audio=target.querySelector('audio');target.querySelector('[data-creative-play-sound]').addEventListener('click',async()=>{try{await audio.play()}catch{toast('Use the Play button on the audio controls.')}});audio.addEventListener('error',()=>toast('This saved audio could not be decoded. Try downloading it.'));return}const del=e.target.closest('[data-creative-delete]');if(del){if(!confirm('Delete this generated track?'))return;const t=creativeMusicRows.find(x=>x.id===del.dataset.creativeDelete);if(!t)return;const {error}=await supabase.storage.from('iyanda-music').remove([t.storage_path]);if(error){toast(error.message);return}const {error:de}=await supabase.from('music_generations').delete().eq('id',t.id).eq('user_id',user.id);if(de){toast(de.message);return}await creativeLoadMusic();toast('Track deleted.')}});
$('#creativeSaveWork').addEventListener('click',async()=>{if(!creativeLastText){toast('Create some text or music first.');return}await savedWorkSave('Creative Studio creation',creativeLastText,'creative',{source:'creative-studio',tab:creativeTab})});
$('#creativeCopy').addEventListener('click',async()=>{if(!creativeLastText){toast('There is no text result to copy.');return}try{await navigator.clipboard.writeText(creativeLastText);toast('Copied.')}catch{toast('Copy is unavailable in this browser.')}});
$('#creativeDownload').addEventListener('click',()=>{if(!creativeLastText){toast('There is no text result to download.');return}const blob=new Blob([creativeLastText],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='Iyanda-Creative-Studio.txt';a.click();URL.revokeObjectURL(url)});

/* Iyanda Saved Work — private, cross-session library */
let savedWorkRows=[];
async function savedWorkLoad(){
 if(!user){const list=$('#savedWorkList');if(list)list.innerHTML='<div class="daily-empty">Sign in to view your private saved work.</div>';return}
 const list=$('#savedWorkList');if(!list)return;
 const {data,error}=await supabase.from('iyanda_saved_work').select('id,title,work_type,content,metadata,created_at,updated_at').eq('user_id',user.id).order('updated_at',{ascending:false}).limit(100);
 if(error){list.innerHTML='<div class="daily-empty">Saved work could not load: '+esc(error.message)+'</div>';return}
 savedWorkRows=data||[];
 list.innerHTML=savedWorkRows.length?savedWorkRows.map(w=>'<div class="workspace-file"><div><b>'+esc(w.title)+'</b><small>'+esc(w.work_type)+' · '+new Date(w.updated_at).toLocaleString()+' · '+w.content.length.toLocaleString()+' characters</small></div><div class="workspace-actions"><button class="btn light small" type="button" data-saved-open="'+w.id+'">Open</button><button class="iconbtn" type="button" data-saved-delete="'+w.id+'" aria-label="Delete saved work">Delete</button></div></div>').join(''):'<div class="daily-empty">Nothing saved yet. Save a report, draft, creative result or language lesson to keep it here.</div>';
}
async function savedWorkSave(title,content,type='note',metadata={}){
 if(!user){openAuth();return false}
 const clean=String(content||'').trim();if(!clean){toast('There is no content to save.');return false}
 if(clean.length>200000){toast('This item is too large to save. Please shorten it.');return false}
 const {error}=await supabase.from('iyanda_saved_work').insert({user_id:user.id,title:String(title||'Saved work').slice(0,180),work_type:type,content:clean,metadata});
 if(error){toast('Could not save your work: '+error.message);return false}
 toast('Saved to My Saved Work.');await savedWorkLoad();return true;
}
const savedWorkList=$('#savedWorkList');if(savedWorkList)savedWorkList.addEventListener('click',async e=>{
 const open=e.target.closest('[data-saved-open]');if(open){const item=savedWorkRows.find(x=>x.id===open.dataset.savedOpen);if(!item)return;$('#workspaceCreateText').value=item.content;$('#workspaceAnswer').style.display='block';$('#workspaceAnswer').textContent=item.content;workspaceLastAnswer=item.content;location.hash='#/workspace';toast('Saved work opened in My Workspace.');return}
 const del=e.target.closest('[data-saved-delete]');if(del){const item=savedWorkRows.find(x=>x.id===del.dataset.savedDelete);if(!item||!confirm('Delete this saved item permanently?'))return;const {error}=await supabase.from('iyanda_saved_work').delete().eq('id',item.id).eq('user_id',user.id);if(error){toast(error.message);return}await savedWorkLoad();toast('Saved item deleted.')}
});
$('#savedWorkRefresh')?.addEventListener('click',savedWorkLoad);

/* Iyanda Global Language Centre */
const languageRunButton=$('#languageRun');if(languageRunButton){$('#languageAction').addEventListener('change',()=>{const action=$('#languageAction').value;$('#languageSource').disabled=action==='detect'||action==='lesson';$('#languageLevel').disabled=action!=='lesson';$('#languageTarget').disabled=action==='detect';$('#languageRun').textContent=action==='translate'?'Translate':action==='detect'?'Detect language':action==='explain'?'Explain phrase':'Create lesson'});$('#languageRun').addEventListener('click',async()=>{const text=$('#languageInput').value.trim();if(!text){toast('Enter text or a lesson topic first.');return}if(!user||!session){toast('Please sign in to use the Language Centre.');openAuth();return}const button=$('#languageRun');button.disabled=true;button.textContent='Working…';$('#languageStatus').textContent='Iyanda AI is processing your request…';$('#languageResult').textContent='Please wait…';try{const {data,error}=await supabase.functions.invoke('iyanda-language',{body:{action:$('#languageAction').value,text,source_language:$('#languageSource').value,target_language:$('#languageTarget').value,level:$('#languageLevel').value}});if(error){let detail=error.message||'The language request failed.';try{const body=await error.context.json();if(body?.error)detail=body.error}catch{}throw new Error(detail)}if(!data?.success||!data?.result)throw new Error(data?.error||'No result was returned.');$('#languageResult').textContent=data.result;$('#languageStatus').textContent='Completed · '+data.action+' · '+(data.model||'Iyanda AI')}catch(error){$('#languageResult').textContent=error?.message||'The language service is temporarily unavailable.';$('#languageStatus').textContent='Request not completed. Please try again.'}finally{button.disabled=false;const action=$('#languageAction').value;button.textContent=action==='translate'?'Translate':action==='detect'?'Detect language':action==='explain'?'Explain phrase':'Create lesson'}});$('#languageSaveWork').addEventListener('click',async()=>{const value=$('#languageResult').textContent.trim();if(!value||value.startsWith('Your translation')||value==='Please wait…'){toast('There is no completed language result to save.');return}await savedWorkSave('Language Centre: '+$('#languageAction').value,value,$('#languageAction').value==='lesson'?'lesson':'language',{source:'language-centre',action:$('#languageAction').value,source_language:$('#languageSource').value,target_language:$('#languageTarget').value})});$('#languageClear').addEventListener('click',()=>{$('#languageInput').value='';$('#languageResult').textContent='Your result will appear here.';$('#languageStatus').textContent=user?'Ready for your next language request.':'Sign in to use the private Language Centre.'});$('#languageCopy').addEventListener('click',async()=>{const value=$('#languageResult').textContent.trim();if(!value||value.startsWith('Your translation')){toast('There is no result to copy yet.');return}try{await navigator.clipboard.writeText(value);toast('Result copied.')}catch{toast('Copy is not available in this browser.')}})}




/* Iyanda One multi-page router with 1.5-second windmill transition */
(()=>{
 const main=document.querySelector('main');
 const pageIds=['home','messengerSection','shop','ai','features','games','farmCentre','customerHub','deliveryInfo','orderTracking','loyalty','afterSales','faq','farmGames','farmQuiz','farmAdventure','harvestChallenge','contact','dailyLifeSection','workspaceSection','creativeStudioSection','languageCentre','admin'];
 const pageNames={home:'Home',messengerSection:'Messenger',shop:'Shop & Products',ai:'Iyanda AI',features:'Services',games:'Games',farmCentre:'Farm Centre',customerHub:'Customer & Seller Hub',deliveryInfo:'Delivery and Collection',orderTracking:'Order Updates',loyalty:'Customer Loyalty',afterSales:'After-sales Support',faq:'Frequently Asked Questions',farmGames:'Farm Games',farmQuiz:'Farm Knowledge Quiz',farmAdventure:'Farm Adventure',harvestChallenge:'Harvest Challenge',contact:'Contact & Support',dailyLifeSection:'Daily Life',workspaceSection:'My Workspace',creativeStudioSection:'Creative Studio',languageCentre:'Language Centre',admin:'Iyanda Admin'};
 const aliases={messenger:'messengerSection',messages:'messengerSection',daily:'dailyLifeSection','daily-life':'dailyLifeSection',workspace:'workspaceSection',creative:'creativeStudioSection','creative-studio':'creativeStudioSection',languages:'languageCentre',language:'languageCentre',services:'features',products:'shop',market:'shop',assistant:'ai',farm:'farmCentre','farm-centre':'farmCentre',seller:'customerHub',sellers:'customerHub','customer-hub':'customerHub','iyanda-admin':'admin','admin-dashboard':'admin',delivery:'deliveryInfo','delivery-info':'deliveryInfo','track-order':'orderTracking',orders:'orderTracking','customer-loyalty':'loyalty','after-sales':'afterSales',faqs:'faq','customer-help':'customerHub',customerAssistant:'customerHub','farm-games':'farmGames','farm-quiz':'farmQuiz','farm-adventure':'farmAdventure','harvest-challenge':'harvestChallenge'};
 const byAlias=id=>pageIds.includes(id)?id:(aliases[id]||'home');
 const current=()=>byAlias((location.hash||'#/home').replace(/^#\/?/,'').split(/[?&]/)[0]);
 const loader=document.getElementById('iyandaPageLoader');
 let transitionTimer=null,transitionToken=0,currentPage=null;
 const showPage=page=>{
  pageIds.forEach(id=>{const el=document.getElementById(id);if(!el)return;const active=id===page;el.classList.toggle('iyanda-active-page',active);el.setAttribute('aria-hidden',active?'false':'true')});
  currentPage=page;
  document.title=(pageNames[page]||'Iyanda One')+' | Iyanda One — A connected global platform';
  const results=document.getElementById('globalSearchResults');if(results)results.classList.remove('show');
  const menu=document.getElementById('mainMenuOverlay');if(menu){menu.classList.remove('show');menu.setAttribute('aria-hidden','true');document.body.style.overflow=''}
  window.scrollTo({top:0,behavior:'instant'});
 };
 const render=(forced,animate=false)=>{
  const page=forced||current();
  if(page==='admin'&&!isAdmin()){location.hash='#/home';return}
  if(page===currentPage&&!animate)return;
  main.classList.add('iyanda-page-mode');
  if(!animate||!currentPage){if(loader)loader.classList.remove('is-visible');showPage(page);return}
  const token=++transitionToken;
  if(transitionTimer)clearTimeout(transitionTimer);
  pageIds.forEach(id=>{const el=document.getElementById(id);if(el){el.classList.remove('iyanda-active-page');el.setAttribute('aria-hidden','true')}});
  const title=loader?.querySelector('.iyanda-loader-title');
  if(title)title.textContent='Opening '+(pageNames[page]||'Iyanda')+'…';
  loader?.classList.add('is-visible');loader?.setAttribute('aria-hidden','false');
  transitionTimer=setTimeout(()=>{
   if(token!==transitionToken)return;
   showPage(page);
   loader?.classList.remove('is-visible');loader?.setAttribute('aria-hidden','true');
   transitionTimer=null;
  },1500);
 };
 const navigate=id=>{
  const page=byAlias(id);
  const hash='#/'+(page==='dailyLifeSection'?'daily-life':page==='workspaceSection'?'workspace':page==='creativeStudioSection'?'creative-studio':page==='languageCentre'?'languages':page);
  if(location.hash!==hash)location.hash=hash;else render(page,true);
 };
 window.iyandaNavigate=navigate;
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');if(!a)return;
  let u;try{u=new URL(a.href,location.href)}catch{return}
  if(u.origin!==location.origin||!u.hash)return;
  const raw=u.hash.replace(/^#\/?/,'').split(/[?&]/)[0];if(!raw)return;
  const page=byAlias(raw);if(!pageIds.includes(page))return;
  e.preventDefault();navigate(page);
 });
 window.addEventListener('hashchange',()=>render(undefined,true));
 render();
})();

/* Global search, main menu and floating Iyanda AI */
(()=>{
 const menu=document.getElementById('mainMenuOverlay');
 const openMenu=()=>{menu.classList.add('show');menu.setAttribute('aria-hidden','false');document.body.style.overflow='hidden'};
 const closeMenu=()=>{menu.classList.remove('show');menu.setAttribute('aria-hidden','true');document.body.style.overflow=''};
 document.getElementById('menuToggle').addEventListener('click',openMenu);
 document.getElementById('closeMainMenu').addEventListener('click',closeMenu);
 menu.addEventListener('click',e=>{if(e.target===menu)closeMenu()});
 menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();document.getElementById('globalSearchResults').classList.remove('show')}});
 document.getElementById('menuAccountAction').addEventListener('click',()=>{closeMenu();if(user){document.getElementById('accountBtn').click()}else openAuth()});
 document.getElementById('menuCartAction').addEventListener('click',()=>{closeMenu();document.getElementById('cartBtn').click()});
 const search=document.getElementById('globalSearch'),results=document.getElementById('globalSearchResults');
 const destinations=[
  {name:'Home',detail:'Welcome to Iyanda One',icon:'🏠',page:'home',keywords:'homepage main menu'},
  {name:'Shop & Products',detail:'Catalogue, products and orders',icon:'🛍️',page:'shop',keywords:'market marketplace store shopping buy products'},
  {name:'Messenger',detail:'Private one-to-one chats',icon:'💬',page:'messengerSection',keywords:'chat messages inbox conversation'},
  {name:'Iyanda AI',detail:'Your intelligent assistant',icon:'✦',page:'ai',keywords:'assistant chatbot ask ai'},
  {name:'Daily Life',detail:'Tasks and daily planning',icon:'📅',page:'dailyLifeSection',keywords:'tasks planner routine everyday'},
  {name:'My Workspace',detail:'Files and AI document tools',icon:'📁',page:'workspaceSection',keywords:'documents files reports workspace'},
  {name:'Creative Studio',detail:'Music, writing and creative tools',icon:'🎨',page:'creativeStudioSection',keywords:'music video images writing design creativity'},
  {name:'Language Centre',detail:'Translation and language learning',icon:'🌍',page:'languageCentre',keywords:'translation languages lessons learning'},
  {name:'Games',detail:'Play and learn',icon:'🎮',page:'games',keywords:'game quiz play'},
  {name:'Services',detail:'Platform features and services',icon:'🧰',page:'features',keywords:'services tools platform features'},
  {name:'Farm Centre',detail:'Farming knowledge, guidance and resources',icon:'🌱',page:'farmCentre',keywords:'agriculture farming crops livestock farm advice'},
  {name:'Customer & Seller Hub',detail:'Seller applications, storefront access and customer help',icon:'🤝',page:'customerHub',keywords:'seller vendor customer account help'},
  {name:'Order History & Delivery Tracking',detail:'View purchases, shipment partners and delivery updates',icon:'🚚',page:'customerHub',keywords:'orders order history shipment tracking delivery dispatch parcel status logistics'},
  {name:'Farm Business & Supply Services',detail:'Agricultural resources and business support',icon:'🚜',page:'farmCentre',keywords:'farm business supply chain produce wholesale feed input sourcing'},
  {name:'Seller Centre',detail:'Manage your seller journey and customer orders',icon:'🏪',page:'customerHub',keywords:'seller centre store management vendor orders'},
  {name:'FAQs',detail:'Answers about orders, payment and delivery',icon:'❔',page:'faq',keywords:'faq frequently asked questions help products delivery payment returns'},
  {name:'Delivery and Collection',detail:'Delivery arrangements and charges',icon:'🚚',page:'deliveryInfo',keywords:'delivery pickup collection shipping fee'},
  {name:'Order Updates',detail:'View your orders and request status updates',icon:'📦',page:'orderTracking',keywords:'order tracking status delivery shipment'},
  {name:'Customer Loyalty',detail:'Request a manual loyalty review',icon:'⭐',page:'loyalty',keywords:'loyalty rewards repeat customer'},
  {name:'After-sales Support',detail:'Help with missing, incorrect or damaged items',icon:'🛠️',page:'afterSales',keywords:'refund damaged missing incorrect order support'},
  {name:'Customer Hub',detail:'Find FAQs, order guidance and customer support',icon:'🤝',page:'customerHub',keywords:'customer hub help assistant support'},
  {name:'Farm Games',detail:'In-app quiz, adventure and harvest challenges',icon:'🚜',page:'farmGames',keywords:'farm games quiz adventure harvest challenge'},
  {name:'Contact & Support',detail:'Contact the Iyanda team',icon:'☎️',page:'contact',keywords:'contact support customer service help'},
  {name:'Iyanda Admin',detail:'Private business dashboard and platform controls',icon:'🔐',page:'admin',keywords:'admin dashboard administrator operations control centre',adminOnly:true}
 ];
 const showResults=()=>{
  const q=search.value.trim().toLowerCase();
  if(!q){results.classList.remove('show');results.innerHTML='';return}
  const matches=destinations.filter(x=>(!x.adminOnly||isAdmin())&&(x.name+' '+x.detail+' '+(x.keywords||'')).toLowerCase().includes(q)).slice(0,10);
  const productMatches=(typeof products!=='undefined'?products:[]).filter(p=>[p.name,p.category,p.description||''].join(' ').toLowerCase().includes(q)).slice(0,5);
  results.innerHTML='';
  matches.forEach(x=>{const b=document.createElement('button');b.type='button';b.className='global-search-result';b.innerHTML='<span class="result-icon">'+x.icon+'</span><span><b>'+x.name+'</b><small>'+x.detail+'</small></span>';b.addEventListener('click',()=>{results.classList.remove('show');search.value='';if(typeof window.iyandaNavigate==='function')window.iyandaNavigate(x.page);else location.hash='#/'+x.page});results.appendChild(b)});
  productMatches.forEach(p=>{const b=document.createElement('button');b.type='button';b.className='global-search-result';const icon=document.createElement('span');icon.className='result-icon';icon.textContent='📦';const wrap=document.createElement('span');const strong=document.createElement('b');strong.textContent=p.name;const small=document.createElement('small');small.textContent='Product · '+(p.category||'Iyanda Market');wrap.append(strong,small);b.append(icon,wrap);b.addEventListener('click',()=>{results.classList.remove('show');document.getElementById('productSearch').value=p.name;renderProducts();document.getElementById('shop').scrollIntoView({behavior:'smooth'})});results.appendChild(b)});
  if(!results.children.length){const empty=document.createElement('div');empty.className='global-search-result';empty.textContent='No matching pages or products found. Try another search.';results.appendChild(empty)}
  results.classList.add('show');
 };
 search.addEventListener('input',showResults);
 search.addEventListener('focus',()=>{if(search.value.trim())showResults()});
 document.addEventListener('click',e=>{if(!e.target.closest('.global-search-wrap'))results.classList.remove('show')});
 document.getElementById('floatingIyandaAI').addEventListener('click',()=>{const button=document.getElementById('floatingIyandaAI');if(button.dataset.opening==='true')return;button.dataset.opening='true';button.disabled=true;button.setAttribute('aria-busy','true');if(typeof window.iyandaNavigate==='function'){window.iyandaNavigate('ai')}else{location.hash='#/ai'}setTimeout(()=>{const input=document.getElementById('aiInput');if(input){input.focus({preventScroll:true});input.scrollIntoView({behavior:'smooth',block:'center'})}button.disabled=false;button.dataset.opening='false';button.removeAttribute('aria-busy')},1500)});
})();

/* In-app customer and farm learning tools */
(()=>{
 const accountButton=document.getElementById('openOrdersAccount');if(accountButton)accountButton.addEventListener('click',()=>document.getElementById('accountBtn')?.click());
 const faqSearch=document.getElementById('faqSearch'),faqList=document.getElementById('faqList'),faqEmpty=document.getElementById('faqNoResults');
 if(faqSearch&&faqList)faqSearch.addEventListener('input',()=>{const q=faqSearch.value.trim().toLowerCase();let visible=0;faqList.querySelectorAll('details').forEach(item=>{const show=item.textContent.toLowerCase().includes(q);item.classList.toggle('hidden',!show);if(show)visible++});faqEmpty?.classList.toggle('hidden',visible>0)});
 const categorySelect=document.getElementById('masterQuizCategory'),partSelect=document.getElementById('masterQuizPart'),statusEl=document.getElementById('masterQuizCategoryStatus'),countEl=document.getElementById('masterQuizQuestionCount'),partLabel=document.getElementById('masterQuizPartLabel'),questionEl=document.getElementById('masterQuizQuestion'),optionsEl=document.getElementById('masterQuizOptions'),feedbackEl=document.getElementById('masterQuizFeedback'),nextEl=document.getElementById('masterQuizNext'),restartEl=document.getElementById('masterQuizRestart'),scoreEl=document.getElementById('masterQuizScore'),barEl=document.getElementById('masterQuizProgressBar');
 const categoryNames={goats:'🐐 Goats',pigs:'🐖 Pigs',cattle:'🐄 Cattle',sheep:'🐑 Sheep',rabbits:'🐇 Rabbits',chickens:'🐓 Chickens',turkeys:'🦃 Turkeys',ducks:'🦆 Ducks','guinea-fowl':'🐦 Guinea fowl','fish-farming':'🐟 Fish farming'};
 let bank=null,activeQuestions=[],quizIndex=0,quizScore=0,hasAnswered=false,loading=false;
 let answerPositions=[];
 const shuffleList=list=>{const a=[...list];for(let i=a.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[a[i],a[k]]=[a[k],a[i]]}return a};
 const makeBalancedPositions=total=>{const pairs=[[0,1],[2,3],[0,2],[1,3],[0,3],[1,2]];const positions=[];for(let start=0,part=0;start<total;start+=50,part++){const length=Math.min(50,total-start),counts=[12,12,12,12];const pair=pairs[part%pairs.length];counts[pair[0]]++;counts[pair[1]]++;const block=[];counts.forEach((count,answer)=>{for(let n=0;n<count;n++)block.push(answer)});positions.push(...shuffleList(block).slice(0,length))}return positions};
 const renderMasterQuestion=()=>{
  if(!questionEl||!bank)return;const q=activeQuestions[quizIndex];if(!q)return;
  hasAnswered=false;countEl.textContent='Question '+(quizIndex+1)+' of '+activeQuestions.length;partLabel.textContent='Part '+q.part+' · Question '+q.number;questionEl.textContent=q.question;optionsEl.innerHTML='';feedbackEl.textContent='Choose one answer.';nextEl.classList.add('hidden');nextEl.textContent=quizIndex===activeQuestions.length-1?'See lesson result':'Next question';
  const correct=q.options.find(o=>o.correct),distractors=shuffleList(q.options.filter(o=>!o.correct));const bankIndex=bank.questions.indexOf(q);const correctPosition=answerPositions[bankIndex]??(bankIndex%4);const displayOptions=[];let distractorIndex=0;for(let i=0;i<4;i++)displayOptions.push(i===correctPosition?correct:distractors[distractorIndex++]);
  displayOptions.forEach((option,index)=>{const button=document.createElement('button');button.type='button';button.className='game-option';const answerText=String(option.text||'').replace(/^[A-D]\.\s*/,'');button.textContent='ABCD'[index]+'. '+answerText;button.addEventListener('click',()=>{if(hasAnswered)return;hasAnswered=true;const ok=option.correct===true;if(ok)quizScore+=2;const correctText=String(correct.text||'').replace(/^[A-D]\.\s*/,'');feedbackEl.textContent=ok?'Well done! Correct answer: '+correctText+'. You earned +2 Farm Points.':'Not quite. The correct answer is '+correctText+'. Keep going!';optionsEl.querySelectorAll('button').forEach((b,i)=>{b.disabled=true;if(displayOptions[i].correct){b.style.borderColor='var(--g)';b.style.background='#eaf4e6'}});scoreEl.textContent='Practice points: '+quizScore;nextEl.classList.remove('hidden');});optionsEl.appendChild(button)});
  barEl.style.width=((quizIndex/activeQuestions.length)*100)+'%';scoreEl.textContent='Practice points: '+quizScore;
 };
 const setLesson=()=>{if(!bank)return;const total=bank.questions.length;const partCount=Math.ceil(total/50);const previous=partSelect.value;partSelect.innerHTML='<option value="all">All '+total+' questions</option>';for(let p=1;p<=partCount;p++){const first=(p-1)*50+1,last=Math.min(p*50,total),option=document.createElement('option');option.value=String(p);option.textContent='Part '+p+' · Questions '+first+'–'+last;partSelect.appendChild(option)}partSelect.value=previous==='all'||Number(previous)<=partCount?previous:'all';const selected=partSelect.value;activeQuestions=bank.questions.filter(q=>selected==='all'||String(q.part)===selected);quizIndex=0;quizScore=0;const first=selected==='all'?1:(Number(selected)-1)*50+1;const last=selected==='all'?total:Math.min(Number(selected)*50,total);const label=selected==='all'?'All '+total+' questions':'Part '+selected+' · Questions '+first+'–'+last;statusEl.textContent=categoryNames[bank.category]+' · '+total+' questions loaded';statusEl.style.background='#eaf4e6';statusEl.style.color='#17472e';partLabel.textContent=label;renderMasterQuestion()};
 const loadBank=async()=>{const cat=categorySelect.value;loading=true;statusEl.textContent='Loading '+(categoryNames[cat]||cat)+'…';questionEl.textContent='Loading original questions, answers and explanations…';optionsEl.innerHTML='';feedbackEl.textContent='';nextEl.classList.add('hidden');try{const response=await fetch('/farm-quiz-data/'+cat+'.json?v=quiz-balanced-20261120',{cache:'no-store'});if(!response.ok)throw new Error('The question bank could not be loaded (HTTP '+response.status+').');const data=await response.json();const questions=data.questions;if(data.category!==cat||!Array.isArray(questions)||questions.length<150)throw new Error('This category question bank is incomplete.');questions.forEach((q,i)=>{q.number=i+1;q.part=Math.floor(i/50)+1});const seen=new Set();for(let i=0;i<questions.length;i++){const q=questions[i],key=String(q.question||'').trim().toLocaleLowerCase();if(!key||seen.has(key)||!Array.isArray(q.options)||q.options.length!==4||q.options.filter(o=>o.correct===true).length!==1)throw new Error('Question '+(i+1)+' failed the duplicate, answer or four-option check.');seen.add(key)}answerPositions=makeBalancedPositions(questions.length);bank=data;setLesson()}catch(error){bank=null;statusEl.textContent='Unable to load this question bank';statusEl.style.background='#fff0e9';statusEl.style.color='#8b2e17';questionEl.textContent='We could not load this category just now.';feedbackEl.textContent=error.message+' Please check your connection and select the category again.';barEl.style.width='0%'}finally{loading=false}};
 if(categorySelect&&partSelect&&questionEl){categorySelect.addEventListener('change',loadBank);partSelect.addEventListener('change',()=>{if(bank)setLesson()});nextEl.addEventListener('click',()=>{if(!hasAnswered||!activeQuestions.length)return;if(quizIndex<activeQuestions.length-1){quizIndex++;renderMasterQuestion()}else{questionEl.textContent='Lesson complete!';optionsEl.innerHTML='';feedbackEl.textContent='You earned '+quizScore+' practice points out of '+(activeQuestions.length*2)+'. Choose another lesson or category to continue.';countEl.textContent='Completed · '+activeQuestions.length+' questions';partLabel.textContent='Finished';barEl.style.width='100%';nextEl.classList.add('hidden')}});restartEl.addEventListener('click',()=>{if(bank)setLesson()});document.getElementById('masterQuizBack').addEventListener('click',()=>{location.hash='#/farmGames'});loadBank()}
 const adventure=[{q:'Your poultry house feels hot and crowded. What should you check first?',o:['Check ventilation, stocking space and access to clean water','Close every opening to keep the heat inside','Stop providing water'],a:0,e:'Good ventilation, appropriate stocking and clean water help protect bird welfare.'},{q:'You find a bag of feed that smells mouldy. What should you do?',o:['Mix it with fresh feed','Do not feed it; isolate it and seek safe disposal guidance','Give it to the youngest animals'],a:1,e:'Do not feed mouldy or contaminated feed. Protect the rest of the feed store.'},{q:'A new animal arrives at your farm. What is a sensible practice?',o:['Mix it immediately with every animal','Ignore its health history','Use an appropriate isolation and health-check process with professional guidance'],a:2,e:'A suitable introduction and health-check process can reduce disease risks.'}];
 let ai=0,adDone=false;const aq=document.getElementById('adventureQuestion'),ao=document.getElementById('adventureOptions'),af=document.getElementById('adventureFeedback'),an=document.getElementById('adventureNext'),as=document.getElementById('adventureStep');
 const drawAdventure=()=>{if(!aq||!ao)return;adDone=false;as.textContent='Farm decision '+(ai+1)+' of '+adventure.length;aq.textContent=adventure[ai].q;ao.innerHTML='';adventure[ai].o.forEach((choice,index)=>{const b=document.createElement('button');b.type='button';b.className='game-option';b.textContent=choice;b.addEventListener('click',()=>{if(adDone)return;adDone=true;const ok=index===adventure[ai].a;af.textContent=(ok?'Good decision. ':'Consider this safer option. ')+adventure[ai].e;ao.querySelectorAll('button').forEach((x,i)=>{x.disabled=true;if(i===adventure[ai].a)x.style.borderColor='var(--g)'});an.classList.remove('hidden');an.textContent=ai===adventure.length-1?'Finish adventure':'Next decision'});ao.appendChild(b)});af.textContent='Choose your next action.';an.classList.add('hidden')};
 if(aq&&ao){drawAdventure();an.addEventListener('click',()=>{if(!adDone)return;if(ai<adventure.length-1){ai++;drawAdventure()}else{aq.textContent='Adventure complete!';ao.innerHTML='';af.textContent='You completed all three farm decisions. Return to Farm Games to try another activity.';an.classList.add('hidden');as.textContent='Completed'}})}
 const harvest=[{q:'Before planting, what is the best first step?',o:['Check soil, season, water access and suitable crop varieties','Plant any seed without checking field conditions','Ignore weeds and drainage'],a:0,e:'Good crop planning begins with field conditions, season and suitable varieties.'},{q:'During crop growth, what helps you respond early to problems?',o:['Avoid visiting the field','Monitor moisture, weeds, pests and crop health regularly','Wait until harvest to inspect plants'],a:1,e:'Regular field monitoring helps identify issues early and guide timely action.'},{q:'When is it sensible to harvest?',o:['Whenever the field looks empty','Before checking crop maturity','At suitable maturity and under appropriate handling conditions'],a:2,e:'Harvest at suitable maturity and handle produce carefully to protect quality.'}];
 let hi=0,hscore=0,hdone=false;const hq=document.getElementById('harvestQuestion'),ho=document.getElementById('harvestOptions'),hf=document.getElementById('harvestFeedback'),hn=document.getElementById('harvestNext'),hs=document.getElementById('harvestStep'),hsc=document.getElementById('harvestScore');
 const drawHarvest=()=>{if(!hq||!ho)return;hdone=false;hs.textContent='Stage '+(hi+1)+' of '+harvest.length;hq.textContent=harvest[hi].q;ho.innerHTML='';harvest[hi].o.forEach((choice,index)=>{const b=document.createElement('button');b.type='button';b.className='game-option';b.textContent=choice;b.addEventListener('click',()=>{if(hdone)return;hdone=true;const ok=index===harvest[hi].a;if(ok)hscore+=2;hf.textContent=(ok?'Correct decision. +2 practice points. ':'Not quite. ')+harvest[hi].e;ho.querySelectorAll('button').forEach((x,i)=>{x.disabled=true;if(i===harvest[hi].a)x.style.borderColor='var(--g)'});hsc.textContent='Practice points: '+hscore;hn.classList.remove('hidden');hn.textContent=hi===harvest.length-1?'See result':'Next stage'});ho.appendChild(b)});hf.textContent='Choose the best next step.';hn.classList.add('hidden')};
 if(hq&&ho){drawHarvest();hn.addEventListener('click',()=>{if(!hdone)return;if(hi<harvest.length-1){hi++;drawHarvest()}else{hq.textContent='Harvest challenge complete!';ho.innerHTML='';hf.textContent='You earned '+hscore+' practice points out of '+(harvest.length*2)+'.';hn.classList.add('hidden');hs.textContent='Completed'}})}
})();


/* Iyanda One Messenger: isolated private one-to-one messaging UI */
(()=>{
 const $m=id=>document.getElementById(id);
 const state={activeId:null,peerId:null,peerName:'',channel:null,inboxChannel:null,inboxUserId:null,profiles:[],members:[],loading:false};
 const notice=msg=>{const el=$m('messengerNotice');if(el)el.textContent=msg||''};
 const initials=name=>(String(name||'I').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()||'I');
 const dateLabel=value=>{try{return new Date(value).toLocaleString([], {hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'})}catch{return ''}};
 const signedIn=()=>!!user?.id;
 const clearChannel=()=>{if(state.channel){supabase.removeChannel(state.channel);state.channel=null}};
 const clearInboxChannel=()=>{if(state.inboxChannel){supabase.removeChannel(state.inboxChannel);state.inboxChannel=null;state.inboxUserId=null}};
 function subscribeInbox(){if(!signedIn())return;if(state.inboxChannel&&state.inboxUserId===user.id)return;clearInboxChannel();state.inboxUserId=user.id;state.inboxChannel=supabase.channel('iyanda-messenger-inbox-'+user.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'messenger_conversation_members',filter:'user_id=eq.'+user.id},()=>loadInbox()).on('postgres_changes',{event:'UPDATE',schema:'public',table:'messenger_conversations'},()=>loadInbox()).subscribe();}
 function setChatVisible(active){$m('messengerChatEmpty').hidden=active;$m('messengerChatActive').hidden=!active}
 function requireAuth(){if(!signedIn()){notice('Please sign in to use Messenger.');setChatVisible(false);return false}notice('');return true}
 async function loadProfiles(){
  if(!requireAuth())return;
  const {data,error}=await supabase.from('messenger_profiles').select('user_id,display_name,discoverable').eq('discoverable',true).neq('user_id',user.id).order('display_name').limit(100);
  if(error){notice('Unable to load members: '+error.message);return}
  state.profiles=data||[];
  const {data:ownProfile}=await supabase.from('messenger_profiles').select('discoverable').eq('user_id',user.id).maybeSingle();
  $m('messengerDiscoverable').checked=ownProfile?.discoverable===true;
  renderPeople();
 }
 function renderPeople(){
  const q=($m('messengerPeopleSearch').value||'').trim().toLowerCase();
  const rows=state.profiles.filter(p=>(p.display_name||'Member').toLowerCase().includes(q)).slice(0,30);
  $m('messengerPeopleResults').innerHTML=rows.length?rows.map(p=>'<button class="messenger-person" type="button" data-peer="'+esc(p.user_id)+'"><span class="messenger-avatar">'+esc(initials(p.display_name))+'</span><span><strong>'+esc(p.display_name||'Iyanda One member')+'</strong><small class="muted">Start a private conversation</small></span></button>').join(''):'<p class="muted" style="font-size:13px">No members found. Members must enable discoverability to appear here.</p>';
 }
 async function loadInbox(){
  if(!requireAuth())return;
  subscribeInbox();
  const {data,error}=await supabase.from('messenger_conversation_members').select('conversation_id,last_read_at,messenger_conversations(id,last_message_preview,last_message_at,created_at)').eq('user_id',user.id).order('joined_at',{ascending:false}).limit(100);
  if(error){notice('Unable to load inbox: '+error.message);return}
  const rows=(data||[]).filter(x=>x.messenger_conversations).sort((a,b)=>new Date(b.messenger_conversations.last_message_at||b.messenger_conversations.created_at)-new Date(a.messenger_conversations.last_message_at||a.messenger_conversations.created_at));
  const ids=rows.map(x=>x.conversation_id);
  const peerMap={};
  if(ids.length){
   const {data:allMembers}=await supabase.from('messenger_conversation_members').select('conversation_id,user_id').in('conversation_id',ids);
   const peerIds=[...new Set((allMembers||[]).filter(m=>m.user_id!==user.id).map(m=>m.user_id))];
   if(peerIds.length){const {data:profiles}=await supabase.from('messenger_profiles').select('user_id,display_name').in('user_id',peerIds);(profiles||[]).forEach(p=>peerMap[p.user_id]=p.display_name||'Iyanda One member')}
   (allMembers||[]).filter(m=>m.user_id!==user.id).forEach(m=>peerMap[m.conversation_id]=peerMap[m.user_id]||'Iyanda One member');
  }
  state.members=rows.map(x=>{const at=x.messenger_conversations.last_message_at||x.messenger_conversations.created_at;const unread=!!x.messenger_conversations.last_message_at&&(!x.last_read_at||new Date(x.messenger_conversations.last_message_at)>new Date(x.last_read_at));return {id:x.conversation_id,preview:x.messenger_conversations.last_message_preview||'No messages yet',at,peer:peerMap[x.conversation_id]||'Private conversation',readAt:x.last_read_at,unread}});
  $m('messengerInboxCount').textContent=state.members.length?state.members.length+' chats':'';
  $m('messengerInbox').innerHTML=state.members.length?state.members.map(x=>'<button type="button" class="messenger-thread" data-conversation="'+esc(x.id)+'"><span class="messenger-avatar">'+esc(initials(x.peer))+'</span><span class="messenger-thread-copy"><strong>'+esc(x.peer)+(x.unread?' <span class="messenger-unread">New</span>':'')+'</strong><small class="muted">'+esc(x.preview)+'</small><small class="muted">'+esc(dateLabel(x.at))+'</small></span></button>').join(''):'<p class="muted" style="font-size:13px">Your inbox is empty. Find a member above to start chatting.</p>';
  const unreadTotal=state.members.filter(x=>x.unread).length;
  const badge=$m('messengerMenuUnread');if(badge){badge.hidden=!unreadTotal;badge.textContent=String(unreadTotal)}
 }
 async function openPeer(peerId){
  if(!requireAuth()||peerId===user.id)return;
  const peer=state.profiles.find(p=>p.user_id===peerId);
  if(!peer){notice('This member is not available for new conversations.');return}
  notice('Opening private conversation…');
  const {data,error}=await supabase.rpc('messenger_start_direct_conversation',{p_other_user:peerId});
  if(error){notice('Could not start conversation: '+error.message);return}
  state.peerId=peerId;state.peerName=peer.display_name||'Iyanda One member';
  await openConversation(data,state.peerName);
  await loadInbox();
 }
 async function openConversation(id,peerName){
  clearChannel();state.activeId=id;state.peerName=peerName||'Private conversation';
  $m('messengerChatName').textContent=state.peerName;$m('messengerChatStatus').textContent='Private one-to-one conversation';
  setChatVisible(true);notice('');await loadMessages();
  const {error:readError}=await supabase.from('messenger_conversation_members').update({last_read_at:new Date().toISOString()}).eq('conversation_id',id).eq('user_id',user.id);
  if(readError)console.warn('Messenger read marker:',readError.message);
  await loadInbox();
  state.channel=supabase.channel('iyanda-messenger-'+id).on('postgres_changes',{event:'INSERT',schema:'public',table:'messenger_messages',filter:'conversation_id=eq.'+id},async payload=>{
   const msg=payload.new;if(msg.sender_id===user?.id)return;appendMessage(msg);await supabase.from('messenger_conversation_members').update({last_read_at:new Date().toISOString()}).eq('conversation_id',id).eq('user_id',user.id);
   await loadInbox();
  }).subscribe();
 }
 function appendMessage(m){
  const box=$m('messengerMessages');if(!box)return;
  if(box.querySelector('[data-message="'+m.id+'"]'))return;
  const empty=box.querySelector('[data-empty-messages]');if(empty)empty.remove();
  const mine=m.sender_id===user?.id,el=document.createElement('div');el.className='messenger-bubble'+(mine?' mine':'');el.dataset.message=m.id;
  el.innerHTML='<div>'+esc(m.body).replace(/\n/g,'<br>')+'</div><time>'+esc(dateLabel(m.created_at))+(mine?' · Sent':'')+'</time>';
  box.appendChild(el);box.scrollTop=box.scrollHeight;
 }
 async function loadMessages(){
  const box=$m('messengerMessages');box.innerHTML='<p class="muted">Loading messages…</p>';
  const {data,error}=await supabase.from('messenger_messages').select('id,conversation_id,sender_id,body,created_at').eq('conversation_id',state.activeId).order('created_at',{ascending:true}).limit(200);
  if(error){box.innerHTML='';notice('Unable to load messages: '+error.message);return}
  box.innerHTML='';(data||[]).forEach(appendMessage);if(!data?.length)box.innerHTML='<p class="muted" data-empty-messages style="text-align:center">This is the beginning of your conversation.</p>';
 }
 async function sendMessage(event){
  event.preventDefault();if(!requireAuth()||!state.activeId)return;
  const input=$m('messengerMessageInput'),body=input.value.trim();if(!body)return;
  const submit=$m('messengerComposer').querySelector('button');submit.disabled=true;
  const {data,error}=await supabase.from('messenger_messages').insert({conversation_id:state.activeId,sender_id:user.id,body}).select('id,conversation_id,sender_id,body,created_at').single();
  submit.disabled=false;
  if(error){notice('Message not sent: '+error.message);return}
  input.value='';appendMessage(data);await supabase.from('messenger_conversation_members').update({last_read_at:new Date().toISOString()}).eq('conversation_id',state.activeId).eq('user_id',user.id);await loadInbox();
 }
 function resetForSignOut(){clearChannel();clearInboxChannel();state.activeId=null;state.peerId=null;setChatVisible(false);$m('messengerInbox').innerHTML='<p class="muted">Sign in to view your conversations.</p>';$m('messengerPeopleResults').innerHTML='';$m('messengerMenuUnread').hidden=true;notice('Sign in to use Messenger.')}
 $m('messengerPeopleSearch').addEventListener('input',renderPeople);
 $m('messengerDiscoverable').addEventListener('change',async e=>{if(!requireAuth())return;const value=e.target.checked;const {error}=await supabase.from('messenger_profiles').update({discoverable:value,updated_at:new Date().toISOString()}).eq('user_id',user.id);if(error){e.target.checked=!value;notice('Could not update your visibility: '+error.message);return}notice(value?'Other members can now find you.':'You are hidden from new member searches.');});
 $m('messengerPeopleResults').addEventListener('click',e=>{const b=e.target.closest('[data-peer]');if(b)openPeer(b.dataset.peer)});
 $m('messengerInbox').addEventListener('click',e=>{const b=e.target.closest('[data-conversation]');if(!b)return;const row=state.members.find(x=>x.id===b.dataset.conversation);openConversation(b.dataset.conversation,row?.peer)});
 $m('messengerComposer').addEventListener('submit',sendMessage);
 $m('messengerRefresh').addEventListener('click',async()=>{await loadProfiles();await loadInbox()});
 $m('messengerBack').addEventListener('click',()=>{clearChannel();state.activeId=null;setChatVisible(false)});
 window.addEventListener('hashchange',()=>{if(location.hash==='#/messenger'&&signedIn()){loadProfiles();loadInbox()}});
 supabase.auth.onAuthStateChange((_event,s)=>{setTimeout(()=>{if(s?.user){if(state.inboxUserId&&state.inboxUserId!==s.user.id)clearInboxChannel();if(location.hash==='#/messenger'){loadProfiles();loadInbox()}}else resetForSignOut()},0)});
 document.addEventListener('click',e=>{const a=e.target.closest('a[href="#/messenger"]');if(a){setTimeout(()=>{if(signedIn()){loadProfiles();loadInbox()}else{notice('Please sign in to use Messenger.');setChatVisible(false)}},100)}});
 if(location.hash==='#/messenger'){setTimeout(()=>{if(signedIn()){loadProfiles();loadInbox()}},500)}
})();

init();renderQuiz();

// Network guidance and user-controlled recovery. Never queue or replay private, order, or payment actions.
(function setupConnectionStatus(){
 const style=document.createElement('style');
 style.textContent='#iyandaConnectionStatus{position:fixed;top:0;left:0;right:0;z-index:10000;padding:11px 16px;text-align:center;font:600 13px/1.4 system-ui,sans-serif;box-shadow:0 3px 14px rgba(0,0,0,.16);display:none}#iyandaConnectionStatus[data-state="offline"]{display:block;background:#7a271a;color:#fff}#iyandaConnectionStatus[data-state="online"]{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:10px;background:#17633b;color:#fff}#iyandaConnectionStatus button{border:1px solid rgba(255,255,255,.8);border-radius:7px;padding:7px 12px;background:#fff;color:#14532d;font:700 12px/1.2 system-ui,sans-serif;cursor:pointer}body.iyanda-offline{padding-top:48px}';
 document.head.appendChild(style);
 const bar=document.createElement('div');
 bar.id='iyandaConnectionStatus';
 bar.setAttribute('role','status');
 bar.setAttribute('aria-live','polite');
 document.body.appendChild(bar);
 let recoveryTimer;
 function showOffline(){
  clearTimeout(recoveryTimer);
  bar.dataset.state='offline';
  bar.textContent='You are offline. Reconnect to continue. Orders, payments and account changes are not saved while offline.';
  document.body.classList.add('iyanda-offline');
 }
 function showOnline(){
  clearTimeout(recoveryTimer);
  if(bar.dataset.state!=='offline')return;
  bar.dataset.state='online';
  bar.replaceChildren();
  const message=document.createElement('span');
  message.textContent='Connection restored. You can continue using Iyanda One.';
  const refresh=document.createElement('button');
  refresh.type='button';
  refresh.textContent='Refresh app';
  refresh.addEventListener('click',()=>{
   if(!navigator.onLine){showOffline();return;}
   const confirmed=window.confirm('Refreshing may discard information that has not been submitted. Orders and payments will not be repeated automatically. Do you want to refresh Iyanda One now?');
   if(confirmed)window.location.reload();
  });
  bar.append(message,refresh);
  document.body.classList.remove('iyanda-offline');
  recoveryTimer=setTimeout(()=>{
   bar.removeAttribute('data-state');
   bar.replaceChildren();
  },12000);
 }
 window.addEventListener('offline',showOffline);
 window.addEventListener('online',showOnline);
 if(!navigator.onLine)showOffline();
})();
