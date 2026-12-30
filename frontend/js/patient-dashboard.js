const API_URL="https://curaskin.onrender.com";
const token=localStorage.getItem("access_token");
const user=JSON.parse(localStorage.getItem("user")||"{}");
if(!token||user.role!=="patient"){
    window.location.href="../index.html";
}
async function apiRequest(endpoint,options={}){
    const response=await fetch(`${API_URL}${endpoint}`,{
        ...options,
        headers:{
            "Authorization":`Bearer ${token}`,
            ...(options.headers||{})
        }
    });
    const data=await response.json();
    if(!response.ok){
        throw new Error(data.detail||"Something went wrong");
    }
    return data;
}
document.getElementById("welcomeName").textContent=user.name||"Patient";
const navLinks=document.querySelectorAll(".nav-link");
const sections=document.querySelectorAll(".dashboard-section");
function showSection(sectionName){
    sections.forEach(section=>{
        section.classList.toggle("active",section.id===sectionName);
    });
    navLinks.forEach(link=>{
        link.classList.toggle("active",link.dataset.section===sectionName);
    });
    if(sectionName==="history") loadHistory();
    if(sectionName==="dermatologists") loadDermatologists();
    if(sectionName==="appointments") loadAppointments();
    if(sectionName==="profile") loadProfile();
}
navLinks.forEach(link=>{
    link.addEventListener("click",()=>{
        showSection(link.dataset.section);
    });
});
document.querySelectorAll(".quick-actions button").forEach(button=>{
    button.addEventListener("click",()=>{
        showSection(button.dataset.section);
    });
});
document.getElementById("logoutBtn").addEventListener("click",()=>{
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    window.location.href="../index.html";
});
async function loadDashboard(){
    try{
        const [history,appointments,doctors]=await Promise.all([
            apiRequest("/predictions/history"),
            apiRequest("/appointments/my-appointments"),
            apiRequest("/appointments/dermatologists")
        ]);
        document.getElementById("totalPredictions").textContent=history.length;
        document.getElementById("totalAppointments").textContent=appointments.length;
        document.getElementById("totalDoctors").textContent=doctors.length;
    }
    catch(error){
        console.error("Dashboard loading error:",error);
    }
}
document.getElementById("predictionForm").addEventListener("submit",async function(e){
    e.preventDefault();
    const image=document.getElementById("skinImage").files[0];
    const result=document.getElementById("predictionResult");
    showSection("prediction");
    const button=document.getElementById("predictBtn");
    if(!image) return;
    const formData=new FormData();
    formData.append("image",image);
    button.disabled=true;
    button.textContent="Processing...";
    result.textContent="Please wait while the image is processed.";
    try{
        const data=await apiRequest("/predictions/upload-image",{
            method:"POST",
            body:formData
        });
         result.innerHTML=`
            <div class="prediction-result-card">
                <h2>Prediction Results</h2>
                <p class="result-subtitle">AI-generated analysis of your uploaded image</p>
                <div class="prediction-table-wrapper">
                    <table class="prediction-table">
                        <thead>
                            <tr>
                                <th>Rank</th>
                                <th>Predicted Condition</th>
                                <th>Confidence</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${data.top_predictions.map((item,index)=>`
                                <tr class="${index===0?"top-result":""}">
                                    <td>
                                        <span class="rank-badge">${index+1}</span>
                                    </td>
                                    <td>${item.disease}</td>
                                    <td class="confidence-value">${(item.confidence*100).toFixed(2)}%</td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        showSection("prediction")
        loadDashboard();
    }catch(error){
        result.textContent=error.message;
    }finally{
        button.disabled=false;
        button.textContent="Upload and Predict";
    }
});
document.getElementById("skinImage").addEventListener("change",function(){
    const fileName=document.getElementById("fileName");
    fileName.textContent=this.files.length ? this.files[0].name : "No file selected";
});
async function loadHistory(){
    const container=document.getElementById("historyList");
    container.textContent="Loading...";
    try{
        const history=await apiRequest("/predictions/history");
        console.log("Prediction history:",history);
        if(history.length===0){
            container.textContent="No prediction history available.";
            return;
        }
        container.innerHTML=history.map((item,index)=>`
            <div class="history-item">
                  <h3>Prediction #${index+1}</h3>
                  <div class="history-results">
                    ${item.top_predictions.map((result,index)=>`
                        <p>
                            ${index+1}. ${result.disease} :
                            ${(result.confidence*100).toFixed(2)}%
                        </p>
                    `).join("")}
                </div>
                <button onclick="viewPredictionImage(${item.id})">
                    View Image
                </button>
            </div>
        `).join("");
    }catch(error){
        container.textContent=error.message;
    }
}
async function viewPredictionImage(id){
    try{
        const response=await fetch(`${API_URL}/predictions/image/${id}`,{
            headers:{"Authorization":`Bearer ${token}`}
        });
        if(!response.ok){
            throw new Error("Unable to load image");}
        const blob=await response.blob();
        const imageURL=URL.createObjectURL(blob);
        document.getElementById("previewImage").src=imageURL;
        document.getElementById("imageModal").style.display="flex";
    }catch(error){
        alert(error.message);
    }
}
function closeImageModal(){
    const modal=document.getElementById("imageModal");
    const image=document.getElementById("previewImage");

    URL.revokeObjectURL(image.src);
    image.src="";
    modal.style.display="none";
}
async function loadDermatologists(){
    const container=document.getElementById("doctorList");
    container.textContent="Loading...";
    try{
        const doctors=await apiRequest("/appointments/dermatologists");
        if(doctors.length===0){
            container.textContent="No approved dermatologists available.";
            return;
        }
        container.innerHTML=doctors.map(doctor=>`
            <div class="doctor-card">
                <h3>${doctor.name}</h3>
                <p>${doctor.medical_qualification||"Qualification not available"}</p>
                <p>${doctor.clinic_name||"Clinic not available"}</p>
                <div class="appointment-input">
                    <label for="date-${doctor.id}">Appointment Date</label>
                    <input type="date" id="date-${doctor.id}">
                </div>
                <div class="appointment-input">
                    <label for="time-${doctor.id}">Appointment Time</label>
                    <input type="time" id="time-${doctor.id}" step="60">
                </div>
                <button onclick="bookAppointment(${doctor.id})">
                    Book Appointment
                </button>
            </div>
        `).join("");
        document.getElementById("totalDoctors").textContent=doctors.length;
    }catch(error){
        container.textContent=error.message;
    }
}
async function bookAppointment(doctorId){
    const dateInput=document.getElementById(`date-${doctorId}`);
    const timeInput=document.getElementById(`time-${doctorId}`);
    const selectedDate=dateInput.value;
    const selectedTime=timeInput.value;
    if(!selectedDate || !selectedTime){
        alert("Please select both appointment date and time.");
        return;
    }
    const appointmentDate=new Date(`${selectedDate}T${selectedTime}:00`);
    if(appointmentDate<=new Date()){
        alert("Please select a future date and time.");
        return;
    }
    try{
        await apiRequest("/appointments/book",{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({
                dermatologist_id:doctorId,
                appointment_date:appointmentDate.toISOString()
            })
        });
       document.getElementById("successModal").style.display="flex";
        dateInput.value="";
        timeInput.value="";
        loadAppointments();
        loadDashboard();
    }catch(error){
        alert(error.message);
    }
}
function closeSuccessModal(){
                document.getElementById("successModal").style.display="none";
            }
async function loadAppointments(){
    const container=document.getElementById("appointmentList");
    container.textContent="Loading...";
    try{
        const appointments=await apiRequest("/appointments/my-appointments");
        console.log("Appointment data:", appointments);
        if(appointments.length===0){
            container.textContent="You have no appointments yet.";
            return;
        }
        container.innerHTML=appointments.map(item=>`
            <div class="history-item">
                <h3>Appointment #${item.id}</h3>
                <p><strong>Dermatologist:</strong> ${item.dermatologist_name}</p>
                <p>Date: ${formatAppointmentDate(item.appointment_date)}</p>
                <p>Status: ${item.status}</p>
                ${item.status==="reschedule_requested"?`
                    <p><strong>Proposed Date:</strong> ${formatAppointmentDate(item.proposed_date)}</p>
                    <button onclick="respondToReschedule(${item.id},'accept')">Accept New Date</button>
                    <button onclick="respondToReschedule(${item.id},'reject')">Reject New Date</button>
                `:""}

                ${["pending","confirmed"].includes(item.status)?`
                    <button onclick="cancelAppointment(${item.id})">Cancel Appointment</button>
                `:""}

                ${item.status==="confirmed"?`
                    <button onclick="rescheduleAppointment(${item.id})">Request Reschedule</button>
                `:""}
            </div>
        `).join("");
    }catch(error){
        container.textContent=error.message;
    }
}
let appointmentToCancel=null;
function cancelAppointment(id){
    appointmentToCancel=id;
    document.getElementById("cancelConfirmModal").style.display="flex";
}
function closeCancelConfirm(){
    document.getElementById("cancelConfirmModal").style.display="none";
    appointmentToCancel=null;
}
async function confirmCancelAppointment(){
    if(appointmentToCancel===null) return;
    try{
        await apiRequest(`/appointments/${appointmentToCancel}/cancel`,{
            method:"PATCH"
        });
        closeCancelConfirm();
        showProfileSuccess(
            "Appointment Cancelled!",
            "Your appointment has been cancelled successfully."
        );
        await loadAppointments();
        await loadDashboard();
    }catch(error){
        closeCancelConfirm();
        alert(error.message);
    }
}
let selectedAppointmentId=null;
function rescheduleAppointment(id){
    selectedAppointmentId=id;
    document.getElementById("rescheduleDate").value="";
    document.getElementById("rescheduleTime").value="";
    document.getElementById("rescheduleDate").min=
        new Date().toLocaleDateString("en-CA");
    document.getElementById("rescheduleModal").style.display="flex";
}
function closeRescheduleModal(){
    document.getElementById("rescheduleModal").style.display="none";
}
async function submitReschedule(){
    const selectedDate=document.getElementById("rescheduleDate").value;
    const selectedTime=document.getElementById("rescheduleTime").value;
    if(!selectedDate || !selectedTime){
        alert("Please select both date and time.");
        return;
    }
    const proposedDate=new Date(`${selectedDate}T${selectedTime}:00`);
    if(proposedDate<=new Date()){
        alert("Please select a future date and time.");
        return;
    }
    try{
        await apiRequest(`/appointments/${selectedAppointmentId}/reschedule`,{
            method:"PATCH",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({
                proposed_date:proposedDate.toISOString()
            })
        });
        closeRescheduleModal();
        document.getElementById("successModal").style.display="flex";
        loadAppointments();
        loadDashboard();
    }catch(error){
        alert(error.message);
    }
}
async function respondToReschedule(id,action){
    console.log("Reschedule response clicked:",id,action);
    try{
        await apiRequest(`/appointments/${id}/reschedule-response`,{
            method:"PATCH",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({action:action})
        });
        alert("Reschedule request processed successfully.");
        loadAppointments();
        loadDashboard();
    }catch(error){
        alert(error.message);
    }
}
function formatAppointmentDate(value){
    const hasTimezone = /Z$|[+-]\d{2}:\d{2}$/i.test(value);
    const date = new Date(
        hasTimezone ? value : `${value}Z`
    );
    return date.toLocaleString("en-IN", {
        dateStyle:"medium",
        timeStyle:"short"
    });
}
async function loadProfile(){
    const container=document.getElementById("profileDetails");
    try{
        const profile=await apiRequest("/users/me");
        container.innerHTML=`
            <div class="profile-info">
                <div class="profile-photo-section">
                    <img id="profileImage" src="" alt="Profile Photo">
                    <h2>${profile.name}</h2>
                    <p>${profile.role}</p>
                    <input type="file" id="profilePhotoInput" accept=".jpg,.jpeg,.png" hidden>
                    <button type="button" onclick="document.getElementById('profilePhotoInput').click()">
                        Change Photo
                    </button>
                </div>
                <h2>Personal Information</h2>
                <label>Full Name</label>
                <input type="text" id="profileName" value="${profile.name||''}">
                <label>Email Address</label>
                <input type="email" id="profileEmail" value="${profile.email||''}">
                <label>Phone Number</label>
                <input type="text" id="profilePhone" value="${profile.phone_number||''}">
                <label>Date of Birth</label>
                <input type="date" id="profileDOB" value="${profile.date_of_birth||''}">
                <h2 style="margin-top:30px;">Account Information</h2>
                <label>Account ID</label>
                <input type="text" value="${profile.id}" disabled>
                <label>Account Role</label>
                <input type="text" value="${profile.role}" disabled>
                <button type="button" onclick="updateProfile()">Save Changes</button>
                <div class="security-section">
                    <h2 style="margin-top:30px;">Security Settings</h2>
                    <p>Protect your account with two-factor authentication.</p>
                    <div class="security-card">
                        <h3>Two-Factor Authentication</h3>
                        <p id="twoFactorStatus">
                            ${profile.is_2fa_enabled ? "Enabled" : "Not enabled"}
                        </p>
                        <button type="button" id="enable2FABtn"
                            onclick="setup2FA()"
                            style="display:${profile.is_2fa_enabled ? "none" : "inline-block"}">
                            Enable 2FA
                        </button>
                        <button type="button" id="disable2FABtn"
                            onclick="disable2FA()"
                            style="display:${profile.is_2fa_enabled ? "inline-block" : "none"}">
                            Disable 2FA
                        </button>
                        <div id="twoFactorSetup" style="display:none;">
                            <p>Scan this QR code using Google Authenticator.</p>
                            <img id="twoFactorQR" src="" alt="2FA QR Code"
                                style="width:200px;height:200px;">
                            <label for="setupOTP">Enter authenticator code</label>
                            <input type="text" id="setupOTP"
                                maxlength="6" inputmode="numeric"
                                placeholder="Enter 6-digit code">
                            <button type="button" onclick="enable2FA()">
                                Verify and Enable
                            </button>
                        </div>
                        <div id="disable2FASection" style="display:none;">
                            <label for="disableOTP">Enter authenticator code</label>
                            <input type="text" id="disableOTP"
                                maxlength="6" inputmode="numeric"
                                placeholder="Enter 6-digit code">
                            <button type="button" onclick="confirmDisable2FA()">
                                Confirm Disable
                            </button>
                        </div>
                        <p id="twoFactorMessage"></p>
                    </div>
                </div>
            </div>
        `;
        loadProfilePhoto();
        document.getElementById("profilePhotoInput").addEventListener("change",uploadProfilePhoto);
    }catch(error){
        container.textContent=error.message;
    }
}
async function loadProfilePhoto(){
    const image=document.getElementById("profileImage");
    try{
        const response=await fetch(`${API_URL}/users/profile/photo`,{
            headers:{
                "Authorization":`Bearer ${token}`
            }
        });
        if(response.ok){
            const blob=await response.blob();
            image.src=URL.createObjectURL(blob);
        }else{
            image.src="../images/default-profile.png";
        }
    }catch(error){
        console.log("Profile photo not available.");
    }
}
async function uploadProfilePhoto(event){
    const file=event.target.files[0];
    if(!file) return;
    if(!["image/jpeg","image/png"].includes(file.type)){
        alert("Only JPG and PNG images are allowed.");
        return;
    }
    if(file.size>5*1024*1024){
        alert("Image must be smaller than 5 MB.");
        return;
    }
    const formData=new FormData();
    formData.append("image",file);
    try{
        const response=await fetch(`${API_URL}/users/profile/photo`,{
            method:"POST",
            headers:{
                "Authorization":`Bearer ${token}`
            },
            body:formData
        });
        const result=await response.json()
        if(!response.ok){
            throw new Error(result.detail||"Photo upload failed.");
        }
        showProfileSuccess("Photo Updated!","Your profile photo has been changed successfully.");
        loadProfilePhoto();
    }catch(error){
        alert(error.message);
    }
}
async function updateProfile(){
    const name=document.getElementById("profileName").value.trim();
    const email=document.getElementById("profileEmail").value.trim();
    const phone_number=document.getElementById("profilePhone").value.trim();
    const date_of_birth=document.getElementById("profileDOB").value;
    if(!name||!email){
        alert("Please fill in your name and email.");
        return;
    }
    try{
        const updatedUser=await apiRequest("/users/profile",{
            method:"PUT",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({
                name,
                email,
                phone_number:phone_number||null,
                date_of_birth:date_of_birth||null
            })
        });
        localStorage.setItem("user",JSON.stringify(updatedUser));
        showProfileSuccess("Profile Updated!","Your personal information has been saved successfully.");
        loadProfile();
    }catch(error){
        alert(error.message);
    }
}
function showProfileSuccess(title,message){
    document.getElementById("profileSuccessTitle").textContent=title;
    document.getElementById("profileSuccessMessage").textContent=message;
    document.getElementById("profileSuccessModal").style.display="flex";
}
function closeProfileSuccess(){
    document.getElementById("profileSuccessModal").style.display="none";
}
async function setup2FA(){
    const message=document.getElementById("twoFactorMessage");
    try{
        const data=await apiRequest("/users/2fa/setup",{
            method:"POST"
        });
        document.getElementById("twoFactorQR").src=data.qr_code;
        document.getElementById("twoFactorSetup").style.display="block";
        document.getElementById("enable2FABtn").style.display="none";
        message.textContent=data.message;
        message.style.color="#2585c5";
    }catch(error){
        message.textContent=error.message;
        message.style.color="red";
    }
}
async function enable2FA(){
    const otp=document.getElementById("setupOTP").value;
    const message=document.getElementById("twoFactorMessage");
    try{
        const data=await apiRequest("/users/2fa/enable",{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({otp})
        });
        showProfileSuccess("2FA Enabled!",data.message);
        loadProfile();
    }catch(error){
        message.textContent=error.message;
        message.style.color="red";
    }
}
function disable2FA(){
    document.getElementById("disable2FASection").style.display="block";
    document.getElementById("disable2FABtn").style.display="none";
}
async function confirmDisable2FA(){
    const otp=document.getElementById("disableOTP").value;
    const message=document.getElementById("twoFactorMessage");
    try{
        const data=await apiRequest("/users/2fa/disable",{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({otp})
        });
        showProfileSuccess("2FA Disabled!",data.message);
        loadProfile();
    }catch(error){
        message.textContent=error.message;
        message.style.color="red";
    }
}
loadDashboard();