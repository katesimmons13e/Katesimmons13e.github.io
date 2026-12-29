document.querySelectorAll('[data-research-doc]').forEach(function(link){
  link.addEventListener('click',function(event){
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    var href=link.getAttribute('href'),title=link.dataset.docTitle,pages=Number(link.dataset.pages);
    document.querySelectorAll('[data-research-doc]').forEach(function(tab){tab.removeAttribute('aria-current')});
    link.setAttribute('aria-current','true');
    var frame=document.getElementById('research-doc-frame');
    frame.title=title;
    frame.src=href+'#view=FitH';
    document.getElementById('research-doc-title').textContent=title;
    document.getElementById('research-doc-pages').textContent=pages+(pages===1?' page':' pages')+' · PDF';
    document.getElementById('research-open').href=href;
    document.getElementById('research-download').href=href;
  });
});
