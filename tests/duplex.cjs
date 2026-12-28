const test=require("node:test");const assert=require("node:assert");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const m={exports:{}};vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,"../gui/lib/duplex.js"),"utf8"),{module:m,console});
const {fillerDue,stablePartial,parseCompanionEvent}=m.exports;
test("filler only after delay once",()=>{assert.equal(fillerDue({sentAt:0,now:3000,enabled:true}),false);assert.equal(fillerDue({sentAt:1000,now:3600,enabled:true}),true);assert.equal(fillerDue({sentAt:1000,now:3600,enabled:true,already:true}),false);assert.equal(fillerDue({sentAt:1000,now:3600,enabled:true,speaking:true}),false);});
test("stable partial needs repeat 3 words",()=>{assert.equal(stablePartial("xin chào bạn","Xin chào  bạn"),true);assert.equal(stablePartial("hi","hi"),false);assert.equal(stablePartial("a b c","a b d"),false);});
test("companion events deduped by seq",()=>{assert.deepEqual(parseCompanionEvent({seq:2,type:"wake"},1),{seq:2,type:"wake",text:""});assert.equal(parseCompanionEvent({seq:1,type:"wake"},1),null);assert.equal(parseCompanionEvent({seq:3,type:"x"},1),null);});

test("companionWake has a Settings toggle and locales",()=>{
 const view=fs.readFileSync(path.resolve(__dirname,"../gui/window/settings-view.js"),"utf8");
 assert.match(view,/voice-conversation-companion-wake/);
 assert.match(view,/draft\.conversation\.companionWake = value/);
 assert.match(view,/settings\.conversation\.companionWake\.description/);
 for(const lang of ["en","vi","es"]){
  const loc=JSON.parse(fs.readFileSync(path.resolve(__dirname,`../gui/locales/${lang}.json`),"utf8"));
  assert.ok(loc["settings.conversation.companionWake"],lang);
  assert.ok(loc["settings.conversation.companionWake.description"],lang);
 }
 const settings=fs.readFileSync(path.resolve(__dirname,"../gui/lib/settings.js"),"utf8");
 assert.match(settings,/companionWake: false/);
});
