(() => {
  const path="/api/v1/management";
  let active;
  function element(tag,text,attrs={}) {
    const el=document.createElement(tag);
    if (text!=null) el.textContent=text;
    Object.assign(el,attrs);
    return el;
  }
  function date(value) {
    return value ? new Date(value).toLocaleString("zh-TW") : "尚未使用";
  }
  function formFeedback(form, button) {
    const feedback=element("p","",{className:"assistant-form-feedback"});
    feedback.setAttribute("role","alert");
    form.append(feedback,button);
    return (message,field) => {
      feedback.textContent=message;
      field?.focus({preventScroll:true});
      field?.scrollIntoView({block:"nearest"});
    };
  }
  async function open(preferredSection) {
    if (active) return;
    const client=window.getVoyageSupabaseClient?.();
    if (!client) return;
    const dialog=element("dialog",null,{className:"assistant-dialog"});
    active=dialog;
    dialog.setAttribute("aria-labelledby","assistant-heading");
    const close=element("button","關閉",{className:"btn btn-secondary",type:"button"});
    close.onclick=()=>dialog.close();
    const heading=element("h2","AI 助理與 API 管理",{id:"assistant-heading"});
    const header=element("div",null,{className:"assistant-header"});
    header.append(heading,close);
    const status=element("p","驗證帳號中…",{role:"status"});
    const content=element("div");
    dialog.append(header,status,content);
    document.body.append(dialog);
    dialog.showModal();
    const hide=()=>dialog.close();
    window.addEventListener("pagehide",hide);
    let userId;
    const subscription=client.auth.onAuthStateChange((_event,session)=>{
      if (!session || (userId && userId!==session.user.id)) dialog.close();
    });
    dialog.onclose=()=>{
      window.removeEventListener("pagehide",hide);
      subscription?.data?.subscription?.unsubscribe();
      content.replaceChildren();
      dialog.remove();
      active=null;
    };
    async function call(body,endpoint=path) {
      const {data:{session}}=await client.auth.getSession();
      if (!session || (userId && userId!==session.user.id) || !dialog.open) throw Error("請重新登入。");
      userId=session.user.id;
      const response=await fetch(endpoint,{
        method:body?"POST":"GET",cache:"no-store",redirect:"error",
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},
        body:body?JSON.stringify(body):undefined
      });
      if (!response.ok) {
        const err=Error(({401:"請重新登入。",403:"授權已變更，請重新開啟管理頁。",
          429:"操作頻繁，請稍候再試。",503:"此環境尚未啟用 AI 連線，或服務暫時無法使用。"
        })[response.status]||"無法完成操作，請重新開啟確認。");
        err.status=response.status;
        throw err;
      }
      return response.json();
    }
    // Review/approve problems are shown next to the button, not in the status line at the top.
    function reviewError(err,stage) {
      if (err?.status===404) return stage==="approve"
        ? "這份預覽已過期或已處理，無法批准。請請助理重新產生預覽。"
        : "找不到這份預覽：預覽只在建立後 15 分鐘內有效，可能已過期、已提交，或編號有誤。請請助理重新產生預覽後再試。";
      if (err?.status===409) return "預覽內容已變更，請重新查看後再批准。";
      if (err?.status===400) return "預覽編號格式不正確，請貼上助理提供的完整編號。";
      return err?.message||"無法讀取預覽，請稍後再試。";
    }
    const readOnlyManager=location.hostname!=="travel-journal-v3.vercel.app";
    async function appendWriteControls() {
      const endpoint="/api/v2/management";
      const {keys,tripsEnabled,pending=[]}=await call(undefined,endpoint);
      const {data:collections,error}=await client.from("favorite_collections")
        .select("id,name").eq("user_id",userId).order("name");
      if (!dialog.open) return;
      if (error) throw Error("無法載入雲端收藏資料夾。");
      const section=element("section");
      section.append(element("h3",readOnlyManager?"收藏寫入（隔離測試）":"收藏寫入"),
        element("p","每把金鑰只限一個收藏資料夾，有效 24 小時。每次寫入都需要本人批准預覽。"));
      section.append(element("p","給 BB：先選收藏資料夾，只查看請勾「讀取收藏」。要新增或編輯才另勾寫入；要改個人評分才勾評分。金鑰建立後填入 BB 的安全憑證欄位。"));
      const form=element("form");
      const collection=element("select",null,{required:true,className:"form-input"});
      collection.append(element("option","請選擇收藏資料夾",{value:""}));
      for (const c of collections||[]) collection.append(element("option",c.name+" · "+c.id.slice(0,8),{value:c.id}));
      const folder=element("label","授權資料夾");
      folder.append(collection);
      form.append(folder);
      const checks=[["favorites:read","讀取收藏"],["favorites:write","提出收藏新增／編輯"],["rating:write","提出變更個人評分"]].map(([scope,label])=>{
        const wrap=element("label",label), box=element("input",null,{type:"checkbox",value:scope});
        wrap.append(box);form.append(wrap);return box;
      });
      const create=element("button","建立 24 小時收藏金鑰",{className:"btn btn-primary"});
      const collectionFeedback=formFeedback(form,create);
      section.append(form);
      form.onsubmit=async e=>{
        e.preventDefault();
        const scopes=checks.filter(box=>box.checked).map(box=>box.value);
        collectionFeedback("");
        if(!scopes.length)return collectionFeedback("請至少勾選 1 項權限。",checks[0]);
        if(!window.confirm("確定授權這個收藏資料夾？金鑰只會顯示一次。"))return;
        create.disabled=true;
        try {
          const {key}=await call({action:"create",collection:collection.value,scopes},endpoint);
          if (!dialog.open) return;
          const secret=element("textarea",null,{value:key,readOnly:true,rows:4,className:"form-input"});
          secret.setAttribute("aria-label","一次性顯示收藏金鑰");
          const done=element("button","已安全保存，隱藏金鑰",{className:"btn btn-primary"});
          done.onclick=()=>{secret.value="";section.replaceChildren();load().catch(failed)};
          section.replaceChildren(secret,done);
          secret.select();
        }catch(e){failed(e);create.disabled=false}
      };
      let tripRows=[];
      if(tripsEnabled){
        const {data,error:tripError}=await client.from("trips").select("id,title").is("archived_at",null).order("title");
        if(!dialog.open)return;
        if(tripError)throw Error("無法載入雲端旅程。");
        tripRows=data||[];
        const tripForm=element("form");
        tripForm.append(element("h4",readOnlyManager?"行程編輯（隔離測試）":"行程編輯"),
          element("p","每把金鑰最多 20 趟旅程，有效 24 小時。新增、修改或刪除支出都要由本人批准預覽。"));
        const tripChoices=element("fieldset");
        const permissionChoices=element("fieldset");
        tripChoices.append(element("legend","選旅程"));
        permissionChoices.append(element("legend","選權限"));
        tripForm.append(tripChoices,permissionChoices);
        const tripBoxes=tripRows.map(trip=>{
          const wrap=element("label",trip.title||trip.id.slice(0,8)),box=element("input",null,{type:"checkbox",value:trip.id});
          wrap.append(box);tripChoices.append(wrap);return box;
        });
        const tripScopes=[["trips:read","讀取行程"],["itinerary:write","提出行程新增／編輯／排序"],["expenses:write","提出新增／修改／刪除支出"]].map(([scope,label])=>{
          const wrap=element("label",label),box=element("input",null,{type:"checkbox",value:scope,checked:scope==="trips:read"});
          wrap.append(box);permissionChoices.append(wrap);return box;
        });
        const tripCreate=element("button","建立 24 小時行程金鑰",{className:"btn btn-primary"});
        const tripFeedback=formFeedback(tripForm,tripCreate);
        tripForm.onsubmit=async e=>{
          e.preventDefault();
          const trips=tripBoxes.filter(b=>b.checked).map(b=>b.value),scopes=tripScopes.filter(b=>b.checked).map(b=>b.value);
          tripFeedback("");
          if(!trips.length)return tripFeedback(tripRows.length?"請至少勾選 1 趟旅程。":"目前沒有可授權的雲端旅程。",tripBoxes[0]);
          if(!scopes.length)return tripFeedback("請至少勾選 1 項權限（只需要查看時可勾「讀取行程」）。",tripScopes[0]);
          if(!window.confirm("確定授權這些旅程？金鑰只會顯示一次。"))return;
          tripCreate.disabled=true;
          try{
            const {key}=await call({action:"create",trips,scopes},endpoint);
            if(!dialog.open)return;
            const secret=element("textarea",null,{value:key,readOnly:true,rows:4,className:"form-input"});
            secret.setAttribute("aria-label","一次性顯示行程金鑰");
            const done=element("button","已安全保存，隱藏金鑰",{className:"btn btn-primary"});
            done.onclick=()=>{secret.value="";section.replaceChildren();load().catch(failed)};
            section.replaceChildren(secret,done);
            secret.select();
          }catch(e){failed(e);tripCreate.disabled=false}
        };
        section.append(tripForm);
      }
      for(const k of keys){
        const row=element("p","金鑰 "+k.id.slice(0,8)+" · "+(k.trips?.length?k.trips.length+" 趟旅程 · ":"")+k.scopes.join("、")+" · "+date(k.expires_at));
        if(k.revoked_at)row.append(" · 已撤銷");
        else if(Date.parse(k.expires_at)>Date.now()){
          const kind=k.trips?.length?"行程":"收藏";
          const revoke=element("button","撤銷"+kind+"金鑰",{className:"btn btn-secondary"});
          revoke.onclick=async()=>{
            if(!window.confirm("確定撤銷這把"+kind+"金鑰？"))return;
            revoke.disabled=true;
            try{await call({action:"revoke",id:k.id},endpoint);await load()}catch(e){failed(e);revoke.disabled=false}
          };
          row.append(revoke);
        }
        section.append(row);
      }
      const review=element("form");
      const approval=element("section",null,{className:"assistant-approval"});
      const pendingTitle=element("h3","待批准（"+pending.length+"）");
      const pendingList=element("div");
      const pendingRows=new Map();
      const manual=element("details");
      manual.append(element("summary","找不到？手動輸入預覽編號"),review);
      const reviewLabel=element("label","助理提供的預覽編號");
      const preview=element("input",null,{className:"form-input",required:true,maxLength:36});
      reviewLabel.append(preview);
      const reviewButton=element("button","查看待審核內容",{className:"btn btn-secondary"});
      const result=element("div",null,{className:"assistant-review-result"});
      result.setAttribute("aria-live","polite");
      review.append(reviewLabel,reviewButton);
      approval.append(pendingTitle,pendingList,manual,result);
      for(const entry of pending){
        const row=element("article");
        const name=collections?.find(c=>c.id===entry.collection)?.name||entry.title;
        row.append(element("strong",name),element("p","有效至 "+date(entry.expires_at)));
        for(const line of entry.summary) row.append(element("p",line));
        const view=element("button","查看並批准",{type:"button",className:"btn btn-primary"});
        view.onclick=()=>{preview.value=entry.id;review.requestSubmit();};
        row.append(view);
        pendingRows.set(entry.id,row);
        pendingList.append(row);
      }
      if(!pendingRows.size)pendingList.append(element("p","目前沒有待批准的預覽。"));
      const showReviewError=message=>{
        const alert=element("p",message,{className:"assistant-review-error",style:"color:#a12d2d;font-weight:600"});
        alert.setAttribute("role","alert");
        result.replaceChildren(alert);
        result.scrollIntoView?.({block:"nearest"});
      };
      review.onsubmit=async e=>{
        e.preventDefault();
        const previewId=preview.value.trim().toLowerCase();
        if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(previewId))
          return showReviewError("預覽編號格式不正確，請貼上助理提供的完整編號（36 個字元）。");
        reviewButton.disabled=true;result.replaceChildren(element("p","讀取預覽中…"));
        try{
          const proposed=await call({action:"review",previewId},endpoint);
          if(!dialog.open)return;
          result.replaceChildren();
          const title=collections?.find(c=>c.id===proposed.collection)?.name||proposed.collection;
          const approve=element("button","批准這份預覽",{type:"button",className:"btn btn-primary"});
          const detail=element("pre",JSON.stringify(proposed.preview,null,2));
          detail.style.whiteSpace="pre-wrap";detail.style.overflowWrap="anywhere";
          approve.onclick=async()=>{
            if(!window.confirm("只批准畫面顯示的內容。確定要允許助理提交？"))return;
            approve.disabled=true;
            try{
              await call({action:"approve",previewId:proposed.id,digest:proposed.digest},endpoint);
              pendingRows.get(proposed.id)?.remove();
              pendingRows.delete(proposed.id);
              pendingTitle.textContent="待批准（"+pendingRows.size+"）";
              result.replaceChildren(element("p","已批准。回到對話跟助理說「已批准」即可。"));
            }catch(e){
              const alert=element("p",reviewError(e,"approve"),{className:"assistant-review-error",style:"color:#a12d2d;font-weight:600"});
              alert.setAttribute("role","alert");
              result.append(alert);approve.disabled=false;
            }
          };
          if(proposed.trip){
            const name=tripRows.find(t=>t.id===proposed.trip)?.title||proposed.preview.title||proposed.trip;
            const list=element("ul");
            for(const line of proposed.preview.summary||[])list.append(element("li",line));
            result.append(element("p","旅程："+name+"（以 revision "+proposed.preview.revision+" 為基準）"),list,detail,approve);
          }else result.append(element("p","收藏資料夾："+title),detail,approve);
        }catch(e){showReviewError(reviewError(e,"review"))}finally{reviewButton.disabled=false}
      };
      content.prepend(approval);
      content.append(section);
      if (preferredSection==="favorites") section.scrollIntoView({block:"start"});
    }
    function failed(err) {
      status.textContent=err.message;
      status.scrollIntoView?.({block:"nearest"});
    }
    async function load() {
      if (!readOnlyManager) {
        content.replaceChildren();
        status.textContent="收藏金鑰只顯示一次，請勿貼到對話。每次寫入都要本人批准。";
        await appendWriteControls();
        return;
      }
      const {trips,keys,events}=await call();
      if (!dialog.open) return;
      content.replaceChildren();
      status.textContent="僅開放讀取。金鑰可交給助理的安全憑證欄位，請勿貼到對話。";
      const form=element("form");
      const makeInput=(caption,props)=>{
        const label=element("label",caption);
        const input=element("input",null,props);
        label.append(input);
        form.append(label);
        return input;
      };
      const name=makeInput("連接器名稱",{required:true,maxLength:60,value:"Muse",className:"form-input"});
      const expiry=makeInput("有效天數（1～90）",{required:true,type:"number",min:"1",max:"90",value:"30",className:"form-input"});
      form.append(element("h3","授權旅程"));
      if (!trips.length) form.append(element("p","沒有可選的雲端旅程。"));
      const choices=trips.map(t=>makeInput(t.title+" · "+t.id.slice(0,8),{type:"checkbox",value:t.id}));
      const favorites=makeInput("另授權我的全部私人收藏（含個人評分）",{type:"checkbox"});
      const submit=element("button","建立唯讀金鑰",{className:"btn btn-primary"});
      const feedback=formFeedback(form,submit);
      form.onsubmit=async event=>{
        event.preventDefault();
        const trips=choices.filter(c=>c.checked).map(c=>c.value);
        const scopes=trips.length?["trips:read"]:[];
        if (favorites.checked) scopes.push("favorites:read");
        feedback("");
        if (!scopes.length) return feedback("請至少勾選 1 趟旅程或私人收藏。",choices[0]||favorites);
        if (!window.confirm("確定授權這些資料？完整金鑰只會顯示一次。")) return;
        submit.disabled=true;
        try {
          const {key}=await call({action:"create",label:name.value,days:Number(expiry.value),trips,scopes});
          if (!dialog.open) return;
          const secret=element("textarea",null,{readOnly:true,value:key,rows:4,className:"form-input",autocomplete:"off"});
          secret.setAttribute("aria-label","一次性顯示金鑰");
          const done=element("button","已安全保存，隱藏金鑰",{className:"btn btn-primary"});
          done.onclick=()=>{secret.value="";content.replaceChildren();load().catch(failed)};
          content.replaceChildren(secret,done);
          status.textContent="僅顯示這一次，請立即存到連接器的 X-API-Key 欄位。";
          secret.select();
        } catch (e) {failed(e);submit.disabled=false}
      };
      content.append(form,element("h3","我的連接器"));
      if (!keys.length) content.append(element("p","尚未建立金鑰。"));
      for (const k of keys) {
        const row=element("article");
        const state=k.revoked_at?"已撤銷":Date.parse(k.expires_at)<=Date.now()?"已過期":"使用中";
        row.append(element("strong",k.label+" · "+k.id.slice(0,8)+" · "+state),
          element("p",k.trips.length+" 趟旅程"+(k.scopes.includes("favorites:read")?"、私人收藏":"")),
          element("p","建立："+date(k.created_at)+"｜到期："+date(k.expires_at)+"｜最後使用："+date(k.last_used)));
        if (state==="使用中") {
          const revoke=element("button","撤銷",{className:"btn btn-secondary"});
          revoke.onclick=async()=>{
            if (!window.confirm("確定立即撤銷這把金鑰？")) return;
            revoke.disabled=true;
            try {await call({action:"revoke",id:k.id});await load()} catch(e){failed(e);revoke.disabled=false}
          };
          row.append(revoke);
        }
        content.append(row);
      }
      content.append(element("h3","最近操作"));
      for (const e of events) content.append(element("p",[date(e.at),e.key_id?.slice(0,8)||"本人",
        e.operation,e.target?.slice(0,8),e.status].filter(Boolean).join(" · ")));
      // v2 is independently gated; unavailable test controls never block the v1 manager.
      appendWriteControls().catch(()=>{});
    }
    load().catch(failed);
  }
  document.addEventListener("click",event=>{
    const trigger=event.target.closest(".account-cloud-assistant");
    if(trigger) open(trigger.dataset.assistantSection);
  });
})();
