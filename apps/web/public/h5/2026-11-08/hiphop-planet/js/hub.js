/* 总览页：只做复制按钮。其余全部交给 CSS，避免任何内联脚本被 CSP 拦掉。 */
document.querySelectorAll('[data-copy]').forEach(function(b){
  b.addEventListener('click',function(){
    var el=document.getElementById(b.dataset.copy);
    if(!el) return;
    var t=el.textContent.trim();
    function done(){b.textContent='已复制';setTimeout(function(){b.textContent='复制'},1600)}
    function sel(){
      var r=document.createRange();r.selectNodeContents(el);
      var s=getSelection();s.removeAllRanges();s.addRange(r);
      b.textContent='已选中，请手动复制';
    }
    try{navigator.clipboard.writeText(t).then(done,sel)}catch(e){sel()}
  });
});
