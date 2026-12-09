(function(){
  'use strict';
  // Fixed reference date, not the device's current date. Year is never rendered.
  var TODAY = new Date(2026, 7, 30, 12);
  var MONTHS=['一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'];
  var WEEK=['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];
  var $=function(id){return document.getElementById(id);};
  var dates=$('dates'), monthView=$('monthView'),dayView=$('dayView'),memo=$('memo');
  var shown=new Date(TODAY.getFullYear(),TODAY.getMonth(),1,12), selected=null;
  var notes=Object.create(null), storageOK=true;
  var nativeHistory = false;
  try {history.replaceState({view:'month'}, '');nativeHistory=true;} catch(e) {}
  var storageKey='mobile-calendar-memos-v1';
  try {var saved=JSON.parse(localStorage.getItem(storageKey)||'{}'); if(saved && typeof saved==='object' && !Array.isArray(saved)){Object.keys(saved).forEach(function(k){if(typeof saved[k]==='string')notes[k]=saved[k];});}} catch(e){storageOK=false;}
  function key(d){return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');}
  function isToday(d){return key(d)===key(TODAY);}
  function dateLabel(d){return (d.getMonth()+1)+'月'+d.getDate()+'日，'+WEEK[d.getDay()];}
  function makeDate(y,m,d){return new Date(y,m,d,12);}
  function renderMonth(){
    var y=shown.getFullYear(),m=shown.getMonth(),first=makeDate(y,m,1),count=makeDate(y,m+1,0).getDate();
    var offset=first.getDay(),cells=Math.ceil((offset+count)/7)*7;
    $('monthTitle').textContent=MONTHS[m];$('monthSubtitle').textContent=count+' 天';
    dates.textContent='';var fragment=document.createDocumentFragment();
    for(var i=0;i<cells;i++){
      (function(d){
        var b=document.createElement('button'),n=document.createElement('span'),cap=document.createElement('span');
        var current=d.getMonth()===m,today=isToday(d),hasNote=!!(notes[key(d)]||'').trim();
        b.type='button';b.className='day'+(current?' current-month':'')+(today?' is-today':'');b.dataset.date=key(d);
        b.setAttribute('aria-label',dateLabel(d)+(today?'，今天':'')+(hasNote?'，有备忘':'')+(!current?'，相邻月份':''));
        if(today)b.setAttribute('aria-current','date');
        n.className='day-number';n.textContent=d.getDate();cap.className='day-caption';
        if(today)cap.appendChild(document.createTextNode('今天'));
        if(hasNote){var dot=document.createElement('span');dot.className='memo-dot';dot.setAttribute('aria-hidden','true');cap.appendChild(dot);}
        b.appendChild(n);b.appendChild(cap);b.addEventListener('click',function(){openDay(d,true);});fragment.appendChild(b);
      })(makeDate(y,m,1-offset+i));
    }
    dates.appendChild(fragment);
  }
  function moveMonth(delta){shown=makeDate(shown.getFullYear(),shown.getMonth()+delta,1);renderMonth();}
  function showMonth(focusDate){
    dayView.hidden=true;monthView.hidden=false;renderMonth();
    if(focusDate){var k=key(focusDate),buttons=dates.querySelectorAll('button');for(var i=0;i<buttons.length;i++){if(buttons[i].dataset.date===k){buttons[i].focus();break;}}}
  }
  function openDay(d,focusHeading){
    if(nativeHistory){try{var state={view:'day',date:key(d)};if(dayView.hidden)history.pushState(state,'');else if(history.state && history.state.view==='day')history.replaceState(state,'');}catch(e){nativeHistory=false;}}
    selected=makeDate(d.getFullYear(),d.getMonth(),d.getDate());shown=makeDate(d.getFullYear(),d.getMonth(),1);
    $('detailMonth').textContent=MONTHS[d.getMonth()];$('detailNumber').textContent=d.getDate();var small=document.createElement('small');small.textContent='日';$('detailNumber').appendChild(small);
    $('detailWeekday').textContent=WEEK[d.getDay()];$('todayTag').hidden=!isToday(d);$('detailCard').classList.toggle('is-today',isToday(d));
    memo.value=notes[key(d)]||'';$('memoStatus').textContent=storageOK?'备忘自动保存在本机':'当前环境不支持本地保存，刷新后可能丢失';
    monthView.hidden=true;dayView.hidden=false;if(focusHeading)$('detailNumber').focus();
  }
  $('prevMonth').addEventListener('click',function(){moveMonth(-1);});$('nextMonth').addEventListener('click',function(){moveMonth(1);});
  var pendingToday=false;
  function returnMonth(today){
    if(today){shown=makeDate(TODAY.getFullYear(),TODAY.getMonth(),1);}
    var focus=today?TODAY:selected;
    if(today)selected=null;
    showMonth(focus);
  }
  function closeDay(today){
    if(!dayView.hidden && nativeHistory && history.state && history.state.view==='day'){
      pendingToday=today;history.back();
    }else{returnMonth(today);}
  }
  window.addEventListener('popstate',function(e){
    if(e.state && e.state.view==='day' && e.state.date){
      // Reopen a detail from browser forward history without pushing a new entry.
      var parts=e.state.date.split('-').map(Number);
      dayView.hidden=false;openDay(makeDate(parts[0],parts[1]-1,parts[2]),true);
    }else{var t=pendingToday;pendingToday=false;returnMonth(t);}
  });
  $('todayButton').addEventListener('click',function(){closeDay(true);});
  $('backButton').addEventListener('click',function(){closeDay(false);});
  $('prevDay').addEventListener('click',function(){if(selected)openDay(makeDate(selected.getFullYear(),selected.getMonth(),selected.getDate()-1),false);});
  $('nextDay').addEventListener('click',function(){if(selected)openDay(makeDate(selected.getFullYear(),selected.getMonth(),selected.getDate()+1),false);});
  memo.addEventListener('input',function(){if(!selected)return;var k=key(selected);if(memo.value.trim())notes[k]=memo.value;else delete notes[k];try{localStorage.setItem(storageKey,JSON.stringify(notes));storageOK=true;$('memoStatus').textContent=memo.value.trim()?'已保存在本机':'备忘已清空';}catch(e){storageOK=false;$('memoStatus').textContent='无法本地保存，备忘仅在当前页面有效';}});
  var touchStart=null;
  dates.addEventListener('touchstart',function(e){if(e.touches.length===1)touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY};else touchStart=null;},{passive:true});
  dates.addEventListener('touchcancel',function(){touchStart=null;},{passive:true});
  dates.addEventListener('touchend',function(e){if(!touchStart||!e.changedTouches.length)return;var t=e.changedTouches[0],dx=t.clientX-touchStart.x,dy=t.clientY-touchStart.y;touchStart=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5){if(e.cancelable)e.preventDefault();moveMonth(dx<0?1:-1);}}, {passive:false});
  renderMonth();
})();
