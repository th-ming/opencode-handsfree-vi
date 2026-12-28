/** Companion-owned-audio bridge helpers (full-duplex roadmap). Pure logic. */
const FILLER_AFTER_MS = 2500;
function fillerDue({sentAt,now,enabled,speaking,already}){return Boolean(enabled&&!already&&!speaking&&sentAt>0&&now-sentAt>=FILLER_AFTER_MS);}
/** Stable partial: same normalized text twice and >=3 words -> speculative caption/send candidate. */
function stablePartial(prev,next){const norm=s=>String(s||"").trim().toLowerCase().replace(/\s+/g," ");const a=norm(prev),b=norm(next);return Boolean(b&&a===b&&b.split(" ").length>=3);}
function parseCompanionEvent(payload,lastSeq){if(!payload||typeof payload!=="object")return null;const seq=Number(payload.seq);if(!Number.isFinite(seq)||seq<=lastSeq)return null;if(payload.type!=="wake"&&payload.type!=="partial")return null;return{seq,type:payload.type,text:String(payload.text||"")};}
module.exports={FILLER_AFTER_MS,fillerDue,stablePartial,parseCompanionEvent};
