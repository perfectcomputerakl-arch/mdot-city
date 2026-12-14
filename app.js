const toast = document.getElementById('toast');
function showToast(message){toast.textContent=message;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2600)}
function applyPin(){
  const pin=document.getElementById('pinInput').value.trim();
  if(!/^\\d{6}$/.test(pin)){showToast('Please enter a valid 6-digit PIN code.');return}
  document.getElementById('pinLabel').textContent=pin;
  showToast('PIN saved for this preview. Location verification will be added next.');
}
document.getElementById('applyPin').addEventListener('click',applyPin);
document.getElementById('locationBtn').addEventListener('click',()=>showToast('Location access will be connected in the next stage.'));
document.getElementById('searchForm').addEventListener('submit',e=>{
  e.preventDefault();const q=document.getElementById('searchInput').value.toLowerCase().trim();
  let shown=0;document.querySelectorAll('.shop-card').forEach(card=>{const match=!q||card.dataset.search.includes(q)||card.innerText.toLowerCase().includes(q);card.style.display=match?'flex':'none';if(match)shown++});
  document.getElementById('shops').scrollIntoView({behavior:'smooth'});
  showToast(shown?`${shown} matching shop preview(s) found.`:'No matching shop in this sample preview.');
});
document.querySelectorAll('.category').forEach(btn=>btn.addEventListener('click',()=>{
  document.querySelectorAll('.category').forEach(x=>x.classList.remove('selected'));btn.classList.add('selected');
  document.getElementById('searchInput').value=btn.dataset.category;
  showToast(`${btn.dataset.category} selected. Product listings will be connected next.`);
}));
