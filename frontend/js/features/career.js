(function(global){
'use strict';
var StudyPass=global.StudyPass=global.StudyPass||{};
function renderCareer(container){
var Store=StudyPass.Store,Utils=StudyPass.Utils,Components=StudyPass.Components,CONFIG=StudyPass.CONFIG;
var student=Store.getCurrentStudent();
if(!student){container.innerHTML=Components.emptyState("No Profile","Sign in to access your Career Hub.","briefcase");return;}
var already=Store.hasCheckedInToday(student.id);
var freeze=Store.getStreakFreeze(student.id);
container.innerHTML='<div class="stack"><h1 class="page-title">Career Hub</h1>';
container.innerHTML+='<div class="card"><h3 class="card-title">Daily Check-In</h3>';
container.innerHTML+='<button type="button" class="btn btn-primary btn-full '+(already?"btn-ghost":"")+'" id="career-checkin-btn" '+(already?"disabled":"")+'>'+(already?"Checked In Today":"Check In +XP")+'</button></div>';
container.innerHTML+='<div class="card"><div class="row-between"><div><h3 class="card-title">Streak Freeze</h3><p class="muted text-sm">Protect your '+student.streak+'d study streak</p></div><span class="badge badge-pending">'+freeze.remaining+' left</span></div>';
container.innerHTML+='<button type="button" class="btn btn-amber btn-sm btn-full" id="career-use-freeze">Use Freeze</button></div>';
container.innerHTML+='<div class="card"><div class="row-between gap-sm"><h3 class="card-title">Career Goals</h3><button type="button" class="link-btn" id="career-add-goal-btn">+ Add</button></div>';
container.innerHTML+='<form id="career-goal-form" class="stack hidden"><input type="text" id="cg-title" class="input" placeholder="Goal" required />';
container.innerHTML+='<div class="row gap-sm"><select id="cg-track" class="input flex-1"><option>SDE</option><option>Data Science</option><option>GATE</option><option>UPSC</option><option>Banking</option><option>CAT</option><option>Research</option></select><button type="submit" class="btn btn-primary btn-sm">Save</button></div></form><div id="career-goals-list"></div></div>';
container.innerHTML+='<div class="card"><div class="row-between gap-sm"><h3 class="card-title">Internships & Jobs</h3><button type="button" class="link-btn" id="career-add-internship-btn">+ Add</button></div>';
container.innerHTML+='<form id="career-internship-form" class="stack hidden"><input type="text" id="in-company" class="input" placeholder="Company" required /><input type="text" id="in-role" class="input" placeholder="Role" required />';
container.innerHTML+='<div class="row gap-sm"><select id="in-status" class="input flex-1"><option>Applied</option><option>Interview</option><option>Offer</option><option>Accepted</option><option>Rejected</option></select><button type="submit" class="btn btn-primary btn-sm">Save</button></div></form><div id="career-internships-list"></div></div>';
container.innerHTML+='</div>';
container.querySelector("#career-checkin-btn")?.addEventListener("click",function(){
var res=Store.checkInToday(student.id);
if(res.ok){var students=Store.getStudents().map(function(s){return s.id===student.id?{...s,quizXP:(s.quizXP||0)+CONFIG.DAILY_CHECKIN_REWARD_XP}:s});Store.saveStudents(students);Utils.showToast("Checked in! +"+CONFIG.DAILY_CHECKIN_REWARD_XP+" XP");renderCareer(container);}else{Utils.showToast(res.reason||"Already checked in");}
});
container.querySelector("#career-use-freeze")?.addEventListener("click",function(){
var res=Store.useStreakFreeze(student.id);
if(res.ok){Utils.showToast("Streak freeze used. "+res.remaining+" left");renderCareer(container);}else{Utils.showToast(res.reason||"No freezes left");}
});
var goalForm=container.querySelector("#career-goal-form");
var addGoalBtn=container.querySelector("#career-add-goal-btn");
var editingGoalId=null;
addGoalBtn?.addEventListener("click",function(){editingGoalId=null;goalForm.classList.remove("hidden");});
goalForm?.addEventListener("submit",function(e){
e.preventDefault();
var title=container.querySelector("#cg-title").value.trim();
var track=container.querySelector("#cg-track").value;
if(!title)return;
if(editingGoalId)Store.updateCareerGoal(editingGoalId,{title:title,track:track});else Store.addCareerGoal(student.id,{title:title,track:track,status:"Active"});
editingGoalId=null;
goalForm.classList.add("hidden");
renderCareer(container);
});
renderGoalsList(container);
var inForm=container.querySelector("#career-internship-form");
var addInBtn=container.querySelector("#career-add-internship-btn");
var editingInId=null;
addInBtn?.addEventListener("click",function(){editingInId=null;inForm.classList.remove("hidden");});
inForm?.addEventListener("submit",function(e){
e.preventDefault();
var company=container.querySelector("#in-company").value.trim();
var role=container.querySelector("#in-role").value.trim();
var status=container.querySelector("#in-status").value;
if(!company||!role)return;
if(editingInId)Store.updateInternship(editingInId,{company:company,role:role,status:status});else Store.addInternship(student.id,{company:company,role:role,status:status});
editingInId=null;
inForm.classList.add("hidden");
renderInternshipsList(container);
});
renderInternshipsList(container);
}
function renderGoalsList(container){
var Store=StudyPass.Store,Utils=StudyPass.Utils;
var student=Store.getCurrentStudent();
var goals=Store.getCareerGoals(student.id);
var list=container.querySelector("#career-goals-list");
if(!list)return;
list.innerHTML=goals.length?goals.map(function(g){return'<div class="entity-row"><div class="entity-copy"><strong>'+Utils.escapeHtml(g.title)+'</strong><p class="muted text-xs">'+Utils.escapeHtml(g.track)+' · '+g.status+'</p></div><div class="row gap-xs"><button type="button" class="btn btn-ghost btn-sm" data-cg-edit="'+g.id+'">Edit</button><button type="button" class="icon-btn-sm" data-cg-delete="'+g.id+'">'+Components.iconSvg("trash",15)+'</button></div></div>';}).join(""):'<p class="muted text-sm">No goals yet.</p>';
list.querySelectorAll("[data-cg-edit]").forEach(function(btn){btn.addEventListener("click",function(){var g=goals.find(function(x){return x.id===btn.dataset.cgEdit;});container.querySelector("#cg-title").value=g.title;container.querySelector("#cg-track").value=g.track;container.querySelector("#career-goal-form").classList.remove("hidden");});});
list.querySelectorAll("[data-cg-delete]").forEach(function(btn){btn.addEventListener("click",function(){Store.deleteCareerGoal(btn.dataset.cgDelete);renderGoalsList(container);});});
}
function renderInternshipsList(container){
var Store=StudyPass.Store,Utils=StudyPass.Utils;
var student=Store.getCurrentStudent();
var jobs=Store.getInternships(student.id);
var list=container.querySelector("#career-internships-list");
if(!list)return;
list.innerHTML=jobs.length?jobs.map(function(j){return'<div class="entity-row"><div class="entity-copy"><strong>'+Utils.escapeHtml(j.company)+'</strong><p class="muted text-xs">'+Utils.escapeHtml(j.role)+' · '+j.status+'</p></div><div class="row gap-xs"><button type="button" class="btn btn-ghost btn-sm" data-in-edit="'+j.id+'">Edit</button><button type="button" class="icon-btn-sm" data-in-delete="'+j.id+'">'+Components.iconSvg("trash",15)+'</button></div></div>';}).join(""):'<p class="muted text-sm">No applications yet.</p>';
list.querySelectorAll("[data-in-edit]").forEach(function(btn){btn.addEventListener("click",function(){var j=jobs.find(function(x){return x.id===btn.dataset.inEdit;});container.querySelector("#in-company").value=j.company;container.querySelector("#in-role").value=j.role;container.querySelector("#in-status").value=j.status;container.querySelector("#career-internship-form").classList.remove("hidden");});});
list.querySelectorAll("[data-in-delete]").forEach(function(btn){btn.addEventListener("click",function(){Store.deleteInternship(btn.dataset.inDelete);renderInternshipsList(container);});});
}
StudyPass.renderCareer=renderCareer;
})(window);