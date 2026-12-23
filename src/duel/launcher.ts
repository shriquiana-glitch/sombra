import './launcher.css'

const duel=document.querySelector<HTMLButtonElement>('#duel')!
duel.addEventListener('keydown',event=>{
  if (event.code==='Space' || event.key==='Enter') event.stopPropagation()
})
duel.onclick=()=>location.assign('./duel.html')
