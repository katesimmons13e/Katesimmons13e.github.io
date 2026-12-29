/*
 * Patient registration — public portfolio adaptation of Kate Simmons' MIS 7375
 * Homework 4 (Spring 2026). Original validation functions retained with
 * adjustments for demonstration-only identifiers, privacy and accessibility.
 * No medical record or typed form data is sent or persisted.
 */
"use strict";
const $ = id => document.getElementById(id);
const SAMPLE_KEY = "kate_patient_demo_sample_v1";
const COOKIE_NAME = "kate_patient_demo_returning";
const SAMPLE = Object.freeze({
 fname:"Jamie",mi:"Q",lname:"Example",dob:"1990-04-15",ssn:"000-00-0001",
 address1:"100 Example Lane",address2:"Suite 2",city:"Houston",state:"TX",zip:"77002",
 email:"jamie@example.com",phone:"713-555-0100",symptoms:"Fictional example: mild seasonal symptoms.",
 health:"7",userid:"demo_user",password:"Test!8342",confirmPassword:"Test!8342"
});
const form = $("form");
const status = $("status");
const stateOptions = "AL AK AZ AR CA CO CT DC DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
async function loadStates() {
  try {
    const response = await fetch("states.html", {credentials:"same-origin"});
    if (!response.ok) throw new Error("State list unavailable");
    const html = await response.text();
    const doc = new DOMParser().parseFromString("<select>"+html+"</select>","text/html");
    const codes = [...doc.querySelectorAll("option")].map(option=>option.value).filter(value=>stateOptions.includes(value));
    if(codes.length!==stateOptions.length) throw new Error("Incomplete state list");
    $("state").replaceChildren(new Option("Select",""),...codes.map(s=>new Option(s,s)));
  } catch(error) {
    $("state").replaceChildren(new Option("Select",""),...stateOptions.map(s=>new Option(s,s)));
  }
}
function displayDate() {
  const now = new Date();
  $("date").textContent = now.toLocaleString();
  const dateString = date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
  const earliest = new Date(now);
  earliest.setFullYear(now.getFullYear()-120);
  $("dob").max=dateString(now);
  $("dob").min=dateString(earliest);
}
function clearRemember() {
  try { localStorage.removeItem(SAMPLE_KEY); } catch {}
  document.cookie = COOKIE_NAME+"=; Max-Age=0; Path="+location.pathname.replace(/[^/]*$/,"")+"; SameSite=Lax";
}
function saveSampleFlag() {
  if(!$("rememberMe").checked) { clearRemember();return; }
  // Only a fixed sample-profile flag (not user-supplied values) is persisted.
  try { localStorage.setItem(SAMPLE_KEY,"1"); } catch {}
  document.cookie = COOKIE_NAME+"=1; Max-Age=172800; Path="+location.pathname.replace(/[^/]*$/,"")+"; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"");
}
function hasRememberedSample() {
  try { return localStorage.getItem(SAMPLE_KEY)==="1" && document.cookie.split(";").some(c=>c.trim()===COOKIE_NAME+"=1"); } catch { return false; }
}
let timeLeft=600;
let validated=false;
let completed=false;
function renderTimer() {
  const minutes=Math.floor(timeLeft/60),seconds=timeLeft%60;
  $("timerDisplay").textContent="Session time remaining: "+minutes+"m "+String(seconds).padStart(2,"0")+"s";
  $("timerDisplay").classList.toggle("expiring",timeLeft<=60);
}
function resetTimer(){timeLeft=600;renderTimer();}
function showStatus(message,isError=false) {
  status.textContent=message;
  status.classList.toggle("error-status",isError);
}
function invalidate(){
  validated=false; $("submitBtn").hidden=true;
  $("reviewBox").hidden=true; $("reviewBox").replaceChildren();
  showStatus("");
}
function resetForm(clearPersistence=true) {
  completed=false; form.hidden=false; $("completion").hidden=true;
  form.reset();
  $("password").type="password";$("confirmPassword").type="password";
  $("togglePassword").textContent="Show test password";
  if(clearPersistence) clearRemember();
  $("welcomeBanner").textContent="Welcome, new user!";
  for(const e of document.querySelectorAll(".error")) e.textContent="";
  updateSlider("5");
  invalidate(); resetTimer();
}
function fillSample(){
  invalidate();
  for(const [id,value] of Object.entries(SAMPLE)) $(id).value=value;
  for(const id of ["covid","flu","measles","pox","tetanus"]) $(id).checked=false;
  $("flu").checked=true;
  for(const [group,value] of Object.entries({gender:"Other",vaccinated:"Yes",insurance:"Yes"})){
    const radio=form.querySelector('input[name="'+group+'"][value="'+value+'"]');
    radio.checked=true;
  }
  for(const e of document.querySelectorAll(".error")) e.textContent="";
  updateSlider(SAMPLE.health);resetTimer();
  showStatus("Fictional sample loaded. Try Review data, Validate form, then Simulate submission.");
}
function formatDemoId() {
  const field=$("ssn"), err=$("ssnError");
  const val=field.value.replace(/\D/g,"").slice(0,9);
  field.value=val.slice(0,3)+(val.length>3?"-"+val.slice(3,5):"")+(val.length>5?"-"+val.slice(5):"");
  err.textContent=val.length===0?"":val.length!==9?"Demo ID must have 9 digits":!val.startsWith("000")?"Use only a fictional 000-prefix ID (000-00-0001). Never enter a real SSN.":"";
}

function updateSlider(val) {
    document.getElementById("sliderValue").textContent = val;
}

function forceLowercase() {
    let uid = document.getElementById("userid");
    uid.value = uid.value.toLowerCase();
}

function validateName() {
    let fname = document.getElementById("fname").value;
    let lname = document.getElementById("lname").value;

    // First name: letters, apostrophes, dashes only
    let firstNameRegex = /^[A-Za-z'-]{1,30}$/;

    // Last name: letters, apostrophes, dashes, numbers 2-5 allowed
    let lastNameRegex = /^[A-Za-z0-9'-]{1,30}$/;

    // Only show error if user has typed something
    if (fname.length > 0) {
        document.getElementById("fnameError").textContent =
            firstNameRegex.test(fname) ? "" : "First name: letters, apostrophes, and dashes only (1 to 30 characters)";
    } else {
        document.getElementById("fnameError").textContent = "";
    }

    if (lname.length > 0) {
        document.getElementById("lnameError").textContent =
            lastNameRegex.test(lname) ? "" : "Last name: letters, apostrophes, dashes, and numbers only (1 to 30 characters)";
    } else {
        document.getElementById("lnameError").textContent = "";
    }

}

function validateMI() {
    let mi = document.getElementById("mi").value;
    let err = document.getElementById("miError");

    // Only validate if something was typed
    if (mi.length === 0) {
        err.textContent = "";
        return;
    }

    if (!/^[A-Za-z]$/.test(mi)) {
        err.textContent = "Middle initial: one letter only";
    } else {
        err.textContent = "";
    }
}

function validateDOB() {
    let dobValue = document.getElementById("dob").value;
    let err = document.getElementById("dobError");

    if (!dobValue) {
        err.textContent = "Date of birth is required";
        return;
    }

    let dob = new Date(dobValue+"T00:00:00");
    let today = new Date();

    let minDate = new Date();
    minDate.setFullYear(today.getFullYear() - 120);
    minDate.setHours(0,0,0,0);

    if (dob > today) {
        err.textContent = "Date of birth cannot be in the future";
    } else if (dob < minDate) {
        err.textContent = "Date of birth cannot be more than 120 years ago";
    } else {
        err.textContent = ""; // clears error when fixed
    }
}

function validateAddress1() {
    let a1 = document.getElementById("address1").value;
    let err = document.getElementById("addr1Error");

    if (a1.length === 0) {
        err.textContent = "Address is required";
    } else if (a1.length < 2 || a1.length > 30) {
        err.textContent = "Address must be 2 to 30 characters";
    } else {
        err.textContent = "";
    }

}

function validateAddress2() {
    let a2 = document.getElementById("address2").value;
    let err = document.getElementById("addr2Error");

    // Skip if blank
    if (a2.length === 0) {
        err.textContent = "";
        return;
    }

    if (a2.length < 2 || a2.length > 30) {
        err.textContent = "Address line 2 must be 2 to 30 characters if entered";
    } else {
        err.textContent = "";
    }
}

function validateCity() {
    let city = document.getElementById("city").value;
    let err = document.getElementById("cityError");

    if (city.length === 0) {
        err.textContent = "City is required";
    } else if (city.length < 2 || city.length > 30) {
        err.textContent = "City must be 2 to 30 characters";
    } else {
        err.textContent = "";
    }

}

function validateState() {
    let state = document.getElementById("state").value;
    let err = document.getElementById("stateError");

    if (state === "") {
        err.textContent = "Please select a state";
    } else {
        err.textContent = "";
    }
}

function validateZip() {
    let zip = document.getElementById("zip").value;
    let err = document.getElementById("zipError");

    if (zip.length === 0) {
        err.textContent = "Zip code is required";
        return;
    }

    // Allow 5 digits or zip+4 format (77002-1234)
    if (!/^[0-9]{5}(-[0-9]{4})?$/.test(zip)) {
        err.textContent = "Zip code must be 5 digits, or format 12345-6789";
    } else {
        err.textContent = "";
    }

}

function validatePhone() {
    let phone = document.getElementById("phone").value;
    let err = document.getElementById("phoneError");

    // Skip if blank
    if (phone.length === 0) {
        err.textContent = "";
        return;
    }

    if (!/^[0-9]{3}-[0-9]{3}-[0-9]{4}$/.test(phone)) {
        err.textContent = "Phone format must be 123-456-7890";
    } else {
        err.textContent = "";
    }
}

function validateEmail() {
    let email = document.getElementById("email").value;
    let err = document.getElementById("emailError");

    if (email.length === 0) {
        err.textContent = "Email is required";
        return;
    }

    if (!/^[^@]+@[^@]+\.[a-z]+$/i.test(email)) {
        err.textContent = "Email must be in the format name@domain.com";
    } else {
        err.textContent = "";
    }

}

function validateUserID() {
    let uid = document.getElementById("userid").value;
    let err = document.getElementById("useridError");

    if (uid.length === 0) {
        err.textContent = "";
        return;
    }

    // Must start with a letter, 5-30 chars, only letters/numbers/underscore/dash, no spaces
    if (!/^[a-z][a-z0-9_-]{4,29}$/.test(uid)) {
        err.textContent = "User ID: 5 to 30 characters, must start with a letter, letters/numbers/underscore/dash only, no spaces";
    } else {
        err.textContent = "";
    }
}

function validatePassword() {
    let p = document.getElementById("password").value;
    let c = document.getElementById("confirmPassword").value;
    let uid = document.getElementById("userid").value.toLowerCase();
    let fname = document.getElementById("fname").value.toLowerCase();
    let lname = document.getElementById("lname").value.toLowerCase();

    let err = document.getElementById("passwordError");
    let confirmErr = document.getElementById("confirmError");

    // Must have: lowercase, uppercase, digit, special char (no quotes), 8-30 chars
    let strong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d"]).{8,30}$/;

    if (p.length === 0) {
        err.textContent = "";
    } else if (!strong.test(p) || /["']/.test(p)) {
        err.textContent = "Password must be 8 to 30 characters and include at least 1 uppercase, 1 lowercase, 1 number, and 1 special character (no quotes)";
    } else if (uid.length > 0 && p.toLowerCase().includes(uid)) {
        err.textContent = "Password cannot contain your User ID";
    } else if (fname.length > 0 && p.toLowerCase().includes(fname)) {
        err.textContent = "Password cannot contain your first name";
    } else if (lname.length > 0 && p.toLowerCase().includes(lname)) {
        err.textContent = "Password cannot contain your last name";
    } else {
        err.textContent = "";
    }

    // Check that both password fields match
    if (c.length === 0) {
        confirmErr.textContent = "";
    } else if (p !== c) {
        confirmErr.textContent = "Passwords do not match";
    } else {
        confirmErr.textContent = "";
    }
}


function togglePassword() {
  const showing=$("password").type==="password";
  $("password").type=showing?"text":"password";
  $("confirmPassword").type=showing?"text":"password";
  $("togglePassword").textContent=showing?"Hide test password":"Show test password";
}
function validateAll(announce=true) {
  validateName(); validateMI(); validateDOB();formatDemoId();
  validateAddress1();validateAddress2();validateCity();validateState();
  validateZip();validatePhone();validateEmail();forceLowercase();validateUserID();validatePassword();
  const required={
    fname:"First name",lname:"Last name",dob:"Date of birth",ssn:"Demo identifier",
    address1:"Address",city:"City",state:"State",zip:"ZIP code",email:"Sample email",
    userid:"User ID",password:"Test password",confirmPassword:"Password confirmation"
  };
  const errorIds={address1:"addr1Error",confirmPassword:"confirmError"};
  const errorId=id=>errorIds[id]||id+"Error";
  for(const [id,label] of Object.entries(required)){
    if(!$(id).value) $(errorId(id)).textContent=label+" is required";
  }
  $("genderError").textContent=form.querySelector('input[name="gender"]:checked')?"":"Select a sample gender";
  // Never accept a real SSN or treat a form submission as a server transaction.
  const errors=[...form.querySelectorAll(".error")];
  const failed=errors.find(e=>e.textContent.trim());
  validated=!failed;
  $("submitBtn").hidden=!validated;
  if(announce) showStatus(validated?"All fields passed validation. The simulated submission is now enabled.":"Please fix the marked fields before continuing.",!validated);
  if(failed && announce) failed.scrollIntoView({block:"center",behavior:"smooth"});
  return validated;
}
function reviewData() {
  const value=id=>$(id).value||"Not entered";
  const radio=group=>form.querySelector('input[name="'+group+'"]:checked')?.value||"Not selected";
  const conditions=["covid","flu","measles","pox","tetanus"].filter(id=>$(id).checked).map(id=>({covid:"COVID",flu:"Flu",measles:"Measles",pox:"Chickenpox",tetanus:"Tetanus"}[id]));
  const rows=[
    ["Name",[$("fname").value,$("mi").value,$("lname").value].filter(Boolean).join(" ")||"Not entered"],
    ["Date of birth",value("dob")],["Demo identification","Hidden"],["Email",value("email")],
    ["Phone",value("phone")],["Address",[$("address1").value,$("address2").value,$("city").value,$("state").value,$("zip").value].filter(Boolean).join(", ")||"Not entered"],
    ["Conditions",conditions.join(", ")||"None selected"],["Gender",radio("gender")],["Vaccinated",radio("vaccinated")],
    ["Insurance",radio("insurance")],["Health rating",value("health")],["Symptoms",value("symptoms")],
    ["User ID",value("userid")],["Password","Hidden"]
  ];
  // Use text nodes rather than interpolated HTML to display entered values safely.
  const box=$("reviewBox"), heading=document.createElement("h3"), table=document.createElement("table");
  heading.textContent="Review fictional registration";
  for(const [label,val] of rows){
    const row=table.insertRow(),th=document.createElement("th");
    th.scope="row";th.textContent=label;row.append(th);row.insertCell().textContent=val;
  }
  box.replaceChildren(heading,table);box.hidden=false;
}
function submitDemo() {
  if(!validated || !validateAll(false)){showStatus("Please validate the form before simulating submission.",true);return;}
  // No navigation with a query string, external request, database, or persisted record.
  form.reset();$("reviewBox").replaceChildren();$("reviewBox").hidden=true;
  completed=true;form.hidden=true;$("completion").hidden=false;$("completionTitle").focus();
}
const validationHandlers={
  fname:()=>{validateName();validatePassword()},lname:()=>{validateName();validatePassword()},
  mi:validateMI,dob:validateDOB,ssn:formatDemoId,address1:validateAddress1,address2:validateAddress2,
  city:validateCity,state:validateState,zip:validateZip,email:validateEmail,phone:validatePhone,
  health:()=>updateSlider($("health").value),userid:()=>{forceLowercase();validateUserID();validatePassword()},
  password:validatePassword,confirmPassword:validatePassword
};
form.addEventListener("input",event=>{
  if(event.target.id==="rememberMe")return;
  invalidate();resetTimer();validationHandlers[event.target.id]?.();
});
form.addEventListener("change",event=>{
  if(event.target.id==="rememberMe"){saveSampleFlag();return;}
  resetTimer();validationHandlers[event.target.id]?.();
  if(event.target.name==="gender") $("genderError").textContent="";
});
form.addEventListener("submit",event=>{event.preventDefault();submitDemo()});
$("fillSample").addEventListener("click",()=>{if(completed)resetForm(false);fillSample()});
$("togglePassword").addEventListener("click",togglePassword);
$("reviewBtn").addEventListener("click",reviewData);
$("validateBtn").addEventListener("click",()=>validateAll());
$("submitBtn").addEventListener("click",submitDemo);
$("clearBtn").addEventListener("click",()=>resetForm());
$("restartBtn").addEventListener("click",()=>resetForm());
displayDate();renderTimer();
setInterval(displayDate,1000);
setInterval(()=>{if(completed)return;timeLeft--;renderTimer();if(timeLeft<=0){resetForm();showStatus("Session expired. Form data was cleared.",true)}},1000);
loadStates().then(()=>{
  if(hasRememberedSample()){
    fillSample();$("rememberMe").checked=true;$("welcomeBanner").textContent="Welcome back, fictional sample user!";
  }
});
