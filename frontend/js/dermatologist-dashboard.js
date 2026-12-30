const API_URL = "https://curaskin.onrender.com";
const token = localStorage.getItem("access_token");
const user = JSON.parse(localStorage.getItem("user") || "{}");
if (!token || user.role !== "dermatologist" || user.verification_status !== "approved") {
    window.location.href = "../index.html";
}
document.getElementById("doctorName").textContent = user.name || "Doctor";
const headers = {
    "Authorization": `Bearer ${token}`,
    "Content-Type": "application/json"
};
async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: { ...headers, ...options.headers }
    });
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.detail || "Something went wrong");
    }
    return data;
}
document.querySelectorAll(".nav-link").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".nav-link").forEach(link => {
            link.classList.remove("active");
        });
        document.querySelectorAll(".dashboard-section").forEach(section => {
            section.classList.remove("active");
        });
        button.classList.add("active");
        document.getElementById(button.dataset.section).classList.add("active");
        if(button.dataset.section==="profile"){
            loadProfile();
        }
    });
});
document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    window.location.href = "../index.html";
});
async function loadAppointments() {
    try {
        const appointments = await apiRequest("/appointments/doctor-appointments");
        document.getElementById("totalAppointments").textContent = appointments.length;
        document.getElementById("pendingAppointments").textContent =
            appointments.filter(item => item.status === "pending").length;
        document.getElementById("confirmedAppointments").textContent =
            appointments.filter(item => item.status === "confirmed").length;
        const appointmentList = document.getElementById("appointmentList");
        const recentAppointments = document.getElementById("recentAppointments");
        if (appointments.length === 0) {
            appointmentList.innerHTML = "<p>No appointments yet.</p>";
            recentAppointments.innerHTML = "<p>No appointments yet.</p>";
            document.getElementById("rescheduleList").innerHTML = "<p>No reschedule requests.</p>";
            return;
        }
        appointmentList.innerHTML = "";
        appointments.forEach(item => {
            const date = new Date(item.appointment_date).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short"
            });
            let actions = "";
            if (item.status === "pending") {
                actions = `
                    <button class="confirm-btn" onclick="updateStatus(${item.id},'confirmed')">Confirm</button>
                    <button class="reject-btn" onclick="updateStatus(${item.id},'rejected')">Reject</button>
                `;
            }
            else if (item.status === "confirmed") {
                actions = `
                    <button class="complete-btn" onclick="updateStatus(${item.id},'completed')">Mark Completed</button>
                `;
            }
            appointmentList.innerHTML += `
                <div class="appointment-card">
                    <h3>Appointment #${item.id}</h3>
                    <p>Patient ID: ${item.patient_id}</p>
                    <p>Date: ${date}</p>
                    <p>Status: <span class="status">${item.status}</span></p>
                    ${actions}
                </div>
            `;
        });
        recentAppointments.innerHTML = appointments.slice(-3).reverse().map(item => `
            <div class="appointment-card">
                <h3>Appointment #${item.id}</h3>
                <p>Patient ID: ${item.patient_id}</p>
                <p>Status: <span class="status">${item.status}</span></p>
            </div>
        `).join("");
        loadRescheduleRequests(appointments);
    } catch (error) {
        alert(error.message);
    }
}
let selectedAppointmentId=null;
let selectedAppointmentStatus=null;
function updateStatus(id,newStatus){
    selectedAppointmentId=id;
    selectedAppointmentStatus=newStatus;
    const title=document.getElementById("appointmentConfirmTitle");
    const message=document.getElementById("appointmentConfirmMessage");
    if(newStatus==="confirmed"){
        title.textContent="Confirm Appointment?";
        message.textContent="Are you sure you want to confirm this appointment?";
    }else if(newStatus==="rejected"){
        title.textContent="Reject Appointment?";
        message.textContent="Are you sure you want to reject this appointment?";
    }else if(newStatus==="completed"){
        title.textContent="Complete Appointment?";
        message.textContent="Are you sure you want to mark this appointment as completed?";
    }
    document.getElementById("appointmentConfirmModal").style.display="flex";
}
function closeAppointmentConfirm(){
    document.getElementById("appointmentConfirmModal").style.display="none";
    selectedAppointmentId=null;
    selectedAppointmentStatus=null;
}
async function confirmAppointmentAction(){
    if(selectedAppointmentId===null) return;
    const id=selectedAppointmentId;
    const status=selectedAppointmentStatus;
    try{
        await apiRequest(`/appointments/${id}/status?new_status=${status}`,{
            method:"PATCH"
        });
        closeAppointmentConfirm();
        const messages={
            confirmed:["Appointment Confirmed!","The appointment has been confirmed successfully."],
            rejected:["Appointment Rejected!","The appointment has been rejected successfully."],
            completed:["Appointment Completed!","The appointment has been marked as completed."]
        };
        document.getElementById("appointmentSuccessTitle").textContent=messages[status][0];
        document.getElementById("appointmentSuccessMessage").textContent=messages[status][1];
        document.getElementById("appointmentSuccessModal").style.display="flex";
        await loadAppointments();
    }catch(error){
        closeAppointmentConfirm();
        alert(error.message);
    }
}
function closeAppointmentSuccess(){
    document.getElementById("appointmentSuccessModal").style.display="none";
}
function loadRescheduleRequests(appointments) {
    const rescheduleList = document.getElementById("rescheduleList");
    const requests = appointments.filter(item =>
        item.status === "reschedule_requested" && item.rescheduled_by === "patient"
    );
    if (requests.length === 0) {
        rescheduleList.innerHTML = "<p>No reschedule requests.</p>";
        return;
    }
    rescheduleList.innerHTML = "";
    requests.forEach(item => {
        const date = new Date(item.proposed_date).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short"
        });
        rescheduleList.innerHTML += `
            <div class="appointment-card">
                <h3>Appointment #${item.id}</h3>
                <p>Patient ID: ${item.patient_id}</p>
                <p>Proposed Date: ${date}</p>
                <p>Status: <span class="status">Reschedule Requested</span></p>
                <button class="confirm-btn" onclick="respondToReschedule(${item.id},'accept')">Accept</button>
                <button class="reject-btn" onclick="respondToReschedule(${item.id},'reject')">Reject</button>
            </div>
        `;
    });
}
async function respondToReschedule(id,action){
    try{
        await apiRequest(`/appointments/${id}/reschedule-response`,{
            method:"PATCH",
            body:JSON.stringify({action:action})
        });
        document.getElementById("appointmentSuccessTitle").textContent="Success!";
        document.getElementById("appointmentSuccessMessage").textContent=
            action==="accept"?"Reschedule request accepted successfully!":"Reschedule request rejected successfully!";
        document.getElementById("appointmentSuccessModal").style.display="flex";
        loadAppointments();
    }catch(error){
        alert(error.message);
    }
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
                <input type="tel" id="profilePhone" value="${profile.phone_number||''}">
                <label>Date of Birth</label>
                <input type="date" id="profileDOB" value="${profile.date_of_birth||''}">
                <h2 style="margin-top:30px;">Account Information</h2>
                <label>Account ID</label>
                <input type="text" value="${profile.id}" disabled>
                <label>Account Role</label>
                <input type="text" value="${profile.role}" disabled>
                <button type="button" onclick="updateProfile()">Save Changes</button>
                <div class="security-section">
                <h2>Security Settings</h2>
                <p>Protect your account with two-factor authentication.</p>
                <div class="security-card">
                    <h3>Google Authenticator</h3>
                    <p id="twoFactorStatus">
                        ${profile.is_2fa_enabled?"2FA Enabled":"2FA Not Enabled"}
                    </p>
                    <button type="button" id="enable2FABtn"
                        onclick="setup2FA()"
                        style="display:${profile.is_2fa_enabled?"none":"inline-block"}">
                        Enable 2FA
                    </button>
                    <button type="button" id="disable2FABtn"
                        onclick="disable2FA()"
                        style="display:${profile.is_2fa_enabled?"inline-block":"none"}">
                        Disable 2FA
                    </button>
                    <div id="twoFactorSetup" style="display:none;">
                        <p>Scan this QR code using Google Authenticator.</p>
                        <img id="twoFactorQR" src="" alt="2FA QR Code">
                        <label>Enter Authenticator Code</label>
                        <input type="text" id="setupOTP" maxlength="6" inputmode="numeric">
                        <button type="button" onclick="enable2FA()">Verify & Enable</button>
                    </div>
                    <div id="disable2FASection" style="display:none;">
                        <label>Enter Authenticator Code</label>
                        <input type="text" id="disableOTP" maxlength="6" inputmode="numeric">
                        <button type="button" onclick="confirmDisable2FA()">Confirm Disable</button>
                    </div>
                    <p id="twoFactorMessage"></p>
                </div>
            </div>
            </div>
        `;
        loadProfilePhoto();
        document.getElementById("profilePhotoInput")
            .addEventListener("change",uploadProfilePhoto);
    }catch(error){
        container.textContent=error.message;
    }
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
    const otp=document.getElementById("setupOTP").value.trim();
    const message=document.getElementById("twoFactorMessage");
    if(!/^\d{6}$/.test(otp)){
        message.textContent="Please enter a valid 6-digit code.";
        message.style.color="red";
        return;
    }
    try{
        const data=await apiRequest("/users/2fa/enable",{
            method:"POST",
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
    const otp=document.getElementById("disableOTP").value.trim();
    const message=document.getElementById("twoFactorMessage");

    if(!/^\d{6}$/.test(otp)){
        message.textContent="Please enter a valid 6-digit code.";
        message.style.color="red";
        return;
    }

    try{
        const data=await apiRequest("/users/2fa/disable",{
            method:"POST",
            body:JSON.stringify({otp})
        });
        showProfileSuccess("2FA Disabled!",data.message);
        loadProfile();
    }catch(error){
        message.textContent=error.message;
        message.style.color="red";
    }
}
async function loadProfilePhoto(){
    const image=document.getElementById("profileImage");
    try{
        const response=await fetch(`${API_URL}/users/profile/photo`,{
            headers:{"Authorization":`Bearer ${token}`}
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
            headers:{"Authorization":`Bearer ${token}`},
            body:formData
        });
        const result=await response.json();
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
            body:JSON.stringify({
                name,
                email,
                phone_number:phone_number||null,
                date_of_birth:date_of_birth||null
            })
        });
        localStorage.setItem("user",JSON.stringify(updatedUser));
        document.getElementById("doctorName").textContent=updatedUser.name||"Doctor";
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
loadAppointments();