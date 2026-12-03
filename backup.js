/* Validate before writing; retain unsupported courses for a later version. */
(() => {
'use strict';
const fail=()=>{throw Error('课程、步骤或笔记格式不正确，未导入。')};
function validate(rows){
 if(!Array.isArray(rows)||rows.length>1000)fail();
 const seen=new Set();
 return rows.map(row=>{
  if(!row||typeof row.id!=='string'||!row.id.trim()||row.id.length>200||!Array.isArray(row.completed)||row.completed.length<1||row.completed.length>1000||row.completed.some(v=>typeof v!=='boolean')||typeof row.notes!=='string'||row.notes.length>10000||(row.quizPassed!==undefined&&typeof row.quizPassed!=='boolean')||!Number.isInteger(row.view)||row.view<0||row.view>=row.completed.length)fail();
  const key=row.id+'\0'+row.completed.length;
  if(seen.has(key))fail();
  seen.add(key);
  return {id:row.id,completed:[...row.completed],view:row.view,notes:row.notes,...(row.quizPassed ? {quizPassed:true} : {})};
 });
}
function merge(old,row){
 const notes=old.notes&&row.notes&&old.notes!==row.notes&&!old.notes.includes(row.notes)?old.notes+'\n\n[导入的笔记]\n'+row.notes:old.notes||row.notes;
 if(notes.length>10000)throw Error('合并后笔记超过 10000 字，请整理后再导入。');
 return {...row,completed:old.completed.map((v,i)=>v||row.completed[i]),notes,...(old.quizPassed||row.quizPassed ? {quizPassed:true} : {})};
}
function prepareImport(data,courses,current,archived=[]){
 if(!data||data.format!=='blueprintlab-backup'||data.version!==1)throw Error('文件不是有效的 Blueprint Lab 备份。');
 const lessons=validate(data.lessons),extra=validate(data.deferredLessons===undefined?[]:data.deferredLessons),saved=validate(archived);
 if(lessons.length+extra.length<1||lessons.length+extra.length+saved.length>1000)fail();
 if(new Set(lessons.map(r=>r.id)).size!==lessons.length)fail();
 const rows=new Map();
 for(const row of [...saved,...extra,...lessons]){
  const key=row.id+'\0'+row.completed.length;
  rows.set(key,rows.has(key)?merge(rows.get(key),row):row);
 }
 const updates=[],deferred=[];
 for(const row of rows.values()){
  const course=courses.find(c=>c.id===row.id);
  if(!course||course.steps.length!==row.completed.length){deferred.push(row);continue}
  updates.push({...merge(current(course),row),course});
 }
 return {updates,deferred};
}
function prepareExport(courses,current,archived=[]){
 const lessons=courses.map(c=>({id:c.id,...current(c)}));
 const {updates,deferred}=prepareImport({format:'blueprintlab-backup',version:1,lessons},courses,current,archived);
 return {lessons:updates.map(({course,...row})=>row),...(deferred.length?{deferredLessons:deferred}:{})};
}
window.BlueprintBackup={prepareImport,prepareExport};
})();

