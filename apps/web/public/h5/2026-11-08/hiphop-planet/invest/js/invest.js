
(function(){
  // copy
  document.querySelectorAll('[data-copy]').forEach(function(b){
    b.addEventListener('click',function(){
      var el=document.getElementById(b.dataset.copy),t=el.textContent.trim();
      function done(){b.textContent='已复制';setTimeout(function(){b.textContent='复制'},1600)}
      function sel(){var r=document.createRange();r.selectNodeContents(el);var s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='已选中'}
      try{navigator.clipboard.writeText(t).then(done,sel)}catch(e){sel()}
    });
  });
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  // progress + dots
  var pg=document.getElementById('pg'),dots=[].slice.call(document.querySelectorAll('.dots a'));
  var secs=dots.map(function(a){return document.querySelector(a.getAttribute('href'))});
  function onScroll(){
    var h=document.documentElement.scrollHeight-innerHeight;
    pg.style.transform='scaleX('+(h>0?scrollY/h:0)+')';
    var cur=0;secs.forEach(function(s,i){if(s&&s.getBoundingClientRect().top<innerHeight*.45)cur=i});
    dots.forEach(function(d,i){d.classList.toggle('on',i===cur)});
  }
  addEventListener('scroll',onScroll,{passive:true});onScroll();
  // counters
  if(!reduce){
    document.querySelectorAll('[data-to]').forEach(function(el){
      var end=+el.dataset.to,t0=null;
      function f(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/1400);el.textContent=Math.round(end*(1-Math.pow(1-p,4)));if(p<1)requestAnimationFrame(f)}
      requestAnimationFrame(f);
    });
  }
  // particle planet
  var cv=document.getElementById('planet'),ctx=cv.getContext('2d');
  var N=innerWidth<700?900:1800,pts=[],W,H,R,cx,cy,dpr=Math.min(2,devicePixelRatio||1),rot=0,mx=0,my=0;
  for(var i=0;i<N;i++){
    var y=1-(i/(N-1))*2,r=Math.sqrt(1-y*y),th=Math.PI*(3-Math.sqrt(5))*i;
    pts.push([Math.cos(th)*r,y,Math.sin(th)*r,Math.random()<.18]);
  }
  var ring=[];for(var k=0;k<220;k++){var a=k/220*Math.PI*2;ring.push([Math.cos(a)*1.55,0,Math.sin(a)*1.55])}
  function size(){
    var b=cv.getBoundingClientRect();W=b.width;H=b.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
    var wide=W>860;R=wide?Math.min(H*.36,W*.22):Math.min(W*.42,H*.24);cx=wide?W*.74:W*.62;cy=wide?H*.5:H*.2;
  }
  size();addEventListener('resize',size);
  addEventListener('pointermove',function(e){mx=(e.clientX/innerWidth-.5);my=(e.clientY/innerHeight-.5)},{passive:true});
  function proj(p,ry,rx){
    var x=p[0],y=p[1],z=p[2];
    var c=Math.cos(ry),s=Math.sin(ry);var x1=x*c+z*s,z1=-x*s+z*c;
    var c2=Math.cos(rx),s2=Math.sin(rx);var y1=y*c2-z1*s2,z2=y*s2+z1*c2;
    return [x1,y1,z2];
  }
  function draw(){
    ctx.clearRect(0,0,W,H);
    var ry=rot+mx*.6,rx=-.35+my*.3;
    var g=ctx.createRadialGradient(cx,cy,R*.2,cx,cy,R*1.6);g.addColorStop(0,'rgba(77,141,247,.18)');g.addColorStop(1,'rgba(7,11,28,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,R*1.6,0,Math.PI*2);ctx.fill();
    for(var i=0;i<N;i++){
      var q=proj(pts[i],ry,rx);if(q[2]<-.15)continue;
      var a=(q[2]+.15)/1.15,s=pts[i][3]?1.9:1.1;
      ctx.fillStyle=pts[i][3]?'rgba(245,164,40,'+(a*.95)+')':'rgba(220,228,255,'+(a*.7)+')';
      ctx.fillRect(cx+q[0]*R,cy+q[1]*R,s,s);
    }
    var tilt=.42;
    for(var k=0;k<ring.length;k++){
      var p=ring[k],a2=rot*1.6+k/ring.length*Math.PI*2,x=Math.cos(a2)*1.55,z=Math.sin(a2)*1.55;
      var q2=proj([x,0,z],0,rx-tilt);
      var front=q2[2]>0;if(!front&&Math.hypot(q2[0],q2[1])<1)continue;
      ctx.fillStyle='rgba(245,164,40,'+(front?.85:.3)+')';
      ctx.fillRect(cx+q2[0]*R,cy+q2[1]*R,k%11===0?3:1.4,k%11===0?3:1.4);
    }
    if(!reduce)rot+=.0025;
    raf=requestAnimationFrame(draw);
  }
  var raf=requestAnimationFrame(draw);
  if(reduce){cancelAnimationFrame(raf);draw();cancelAnimationFrame(raf)}
})();

/* 系统条：深度滚动后浮出「返回总览」 */
(function(){
  var b=document.getElementById('hpBack'); if(!b) return;
  var t=false;
  function upd(){ var y=window.scrollY||document.documentElement.scrollTop; 
    var on=y>420; if(on!==t){ t=on; b.classList.toggle('on',on);} }
  addEventListener('scroll',upd,{passive:true}); upd();
})();
