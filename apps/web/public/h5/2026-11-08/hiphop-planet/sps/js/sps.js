
document.querySelectorAll('[data-copy]').forEach(function(b){
  b.addEventListener('click',function(){
    var el=document.getElementById(b.dataset.copy), t=el.textContent.trim();
    function done(){b.textContent='已复制';setTimeout(function(){b.textContent='复制'},1600)}
    function sel(){var r=document.createRange();r.selectNodeContents(el);var s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='已选中，请手动复制'}
    try{navigator.clipboard.writeText(t).then(done,sel)}catch(e){sel()}
  });
});
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  document.querySelectorAll('[data-count]').forEach(function(el){
    var end=+el.dataset.count,t0=null;
    function f(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/900);el.textContent=Math.round(end*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f)}
    requestAnimationFrame(f);
  });
}

/* 系统条：深度滚动后浮出「返回总览」 */
(function(){
  var b=document.getElementById('hpBack'); if(!b) return;
  var t=false;
  function upd(){ var y=window.scrollY||document.documentElement.scrollTop; 
    var on=y>420; if(on!==t){ t=on; b.classList.toggle('on',on);} }
  addEventListener('scroll',upd,{passive:true}); upd();
})();
