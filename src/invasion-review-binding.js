// Review identity includes the actual controls, including unchecked values and
// dependent source selections. This is UI evidence only, never spending authority.
const canonical=value=>JSON.stringify(value,(_,entry)=>entry&&typeof entry==='object'&&!Array.isArray(entry)?Object.fromEntries(Object.entries(entry).sort(([a],[b])=>a.localeCompare(b))):entry);
export function invasionFormSignature(form){
 if(!form?.dataset?.invasionFormId)return null;
 return canonical({id:form.dataset.invasionFormId,action:form.dataset.invasionForm,base:form.dataset.invasionBase||'',fields:[...form.querySelectorAll('[data-invasion-field]')].map(field=>[field.dataset.invasionField,field.value,field.type==='checkbox'||field.type==='radio'?!!field.checked:null])});
}
export function invasionReviewMatches(review,root,action,payload){
 if(!review||review.action!==action||canonical(review.payload)!==canonical(payload)||!review.formSignature)return false;
 const form=[...root.querySelectorAll('[data-invasion-form-id]')].find(form=>form.dataset.invasionFormId===review.formId&&form.dataset.invasionForm===review.action&&invasionFormSignature(form)===review.formSignature);
 return !!form;
}
export function invalidateInvasionReview(review,field){
 const form=field?.closest?.('[data-invasion-form-id]');
 return review?.formId&&form?.dataset.invasionFormId===review.formId&&invasionFormSignature(form)!==review.formSignature?null:review;
}
