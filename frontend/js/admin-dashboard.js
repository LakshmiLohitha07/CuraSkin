const API_URL="https://curaskin.onrender.com";
const token=localStorage.getItem("access_token");
const user=JSON.parse(localStorage.getItem("user")||"{}");
if(!token||user.role!=="admin"){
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
const isSuperAdmin=user.is_super_admin===true;
document.getElementById("adminName").textContent=user.name||"Admin";
const roleBadge=document.getElementById("adminRole");
if(roleBadge){
    roleBadge.textContent=isSuperAdmin?"Super Admin":"Admin";
}
if(!isSuperAdmin){
    document.querySelectorAll('[data-section="admins"]').forEach(item=>{
        item.style.display="none";
    });
    document.getElementById("admins").style.display="none";
}
const navLinks=document.querySelectorAll(".nav-link");
const sections=document.querySelectorAll(".dashboard-section");
function showSection(sectionName){
    if(sectionName==="admins"&&!isSuperAdmin) return;
    sections.forEach(section=>{
        section.classList.toggle("active",section.id===sectionName);
    });
    navLinks.forEach(link=>{
        link.classList.toggle("active",link.dataset.section===sectionName);
    });
    if(sectionName==="users") loadUsers();
    if(sectionName==="dermatologists") loadDermatologists();
    if(sectionName==="admins"&&isSuperAdmin) loadAdmins();
    if(sectionName==="profile") loadProfile();
}
navLinks.forEach(link=>{
    link.addEventListener("click",()=>{
        showSection(link.dataset.section);
    });
});
document.getElementById("logoutBtn").addEventListener("click",()=>{
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    window.location.href="../index.html";
});
async function loadDashboard(){
    try{
        const [users,doctors]=await Promise.all([
            apiRequest("/users"),
            apiRequest("/pending-dermatologists")
        ]);
        document.getElementById("totalUsers").textContent=users.length;
        document.getElementById("totalDermatologists").textContent=
            users.filter(item=>item.role==="dermatologist").length;
        document.getElementById("pendingApplications").textContent=doctors.length;
    }catch(error){
        console.error("Dashboard error:",error);
    }
}
async function loadUsers(){
    const container=document.getElementById("userList");
    container.textContent="Loading...";
    try{
        const users=await apiRequest("/users");
        if(users.length===0){
            container.textContent="No users found.";
            return;
        }
        container.innerHTML=users.map(item=>`
            <div class="user-card">
                <h3>${item.name}</h3>
                <p>Email: ${item.email}</p>
                <p>Role: ${item.role}</p>
                ${item.role==="dermatologist"?`
                    <p>Verification: ${item.verification_status||"N/A"}</p>
                `:""}
                <button class="view-btn" onclick="viewUserDetails(${item.id})">
                    View Details
                </button>
                <div id="user-details-${item.id}" class="user-details" style="display:none;">
                    <p><strong>User ID:</strong> ${item.id}</p>
                    <p><strong>Name:</strong> ${item.name}</p>
                    <p><strong>Email:</strong> ${item.email}</p>
                    <p><strong>Role:</strong> ${item.role}</p>
                    ${item.role==="dermatologist"?`
                        <p><strong>Qualification:</strong> ${item.medical_qualification||"N/A"}</p>
                        <p><strong>Clinic:</strong> ${item.clinic_name||"N/A"}</p>
                        <p><strong>Registration Number:</strong> ${item.medical_registration_number||"N/A"}</p>
                    `:""}
                </div>
            </div>
        `).join("");
    }catch(error){
        container.textContent=error.message;
    }
}
function viewUserDetails(id){
    const details=document.getElementById(`user-details-${id}`);

    if(details.style.display==="none"){
        details.style.display="block";
    }else{
        details.style.display="none";
    }
}
async function loadDermatologists(){
    const container=document.getElementById("dermatologistList");
    container.textContent="Loading...";
    try{
        const doctors=await apiRequest("/pending-dermatologists");
        if(doctors.length===0){
            container.textContent="No pending applications.";
            return;
        }
        container.innerHTML=doctors.map(doctor=>`
            <div class="doctor-card">
                <h3>${doctor.name}</h3>
                <p>Email: ${doctor.email}</p>
                <p>Qualification: ${doctor.medical_qualification||"N/A"}</p>
                <p>Registration Number: ${doctor.medical_registration_number||"N/A"}</p>
                <p>Clinic: ${doctor.clinic_name||"N/A"}</p>
                <button class="view-btn" onclick="viewCertificate(${doctor.id})">
                    View Certificate
                </button>
                <button class="approve-btn" onclick="updateDoctor(${doctor.id},'approve')">
                    Approve
                </button>
                <button class="reject-btn" onclick="updateDoctor(${doctor.id},'reject')">
                    Reject
                </button>
            </div>
        `).join("");
    }catch(error){
        container.textContent=error.message;
    }
}
let selectedDoctorId=null;
let selectedDoctorAction=null;
function updateDoctor(id,action){
    selectedDoctorId=id;
    selectedDoctorAction=action;
    document.getElementById("doctorConfirmTitle").textContent=
        action==="approve"?"Approve Application?":"Reject Application?";
    document.getElementById("doctorConfirmMessage").textContent=
        action==="approve"
        ?"Are you sure you want to approve this dermatologist application?"
        :"Are you sure you want to reject this dermatologist application?";
    document.getElementById("doctorConfirmModal").style.display="flex";
}
async function confirmDoctorAction(){
    const button=document.getElementById("confirmDoctorBtn");
    if(button.disabled) return;
    button.disabled=true;
    button.textContent="Processing...";
    const id=selectedDoctorId;
    const action=selectedDoctorAction;
    try{
        await apiRequest(`/dermatologists/${id}/${action}`,{
            method:"PATCH"
        });
        closeDoctorConfirm();
        document.getElementById("doctorSuccessTitle").textContent="Success!";
        document.getElementById("doctorSuccessMessage").textContent=
            action==="approve"
            ?"Dermatologist application approved successfully!"
            :"Dermatologist application rejected successfully!";
        document.getElementById("doctorSuccessModal").style.display="flex";
        loadDermatologists();
        loadDashboard();
    }catch(error){
        closeDoctorConfirm();
        alert(error.message);
    }finally{
        button.disabled=false;
        button.textContent="Yes, Continue";
    }
}
function closeDoctorConfirm(){
    document.getElementById("doctorConfirmModal").style.display="none";
    selectedDoctorId=null;
    selectedDoctorAction=null;
}
function closeDoctorSuccess(){
    document.getElementById("doctorSuccessModal").style.display="none";
}
async function viewCertificate(id){
    try{
        const response=await fetch(
            `${API_URL}/dermatologists/${id}/certificate`,
            {headers:{"Authorization":`Bearer ${token}`}}
        );
        console.log("Certificate status:",response.status);
        console.log("Content type:",response.headers.get("content-type"));
        if(!response.ok){
            const data=await response.json();
            throw new Error(data.detail||"Unable to open certificate");
        }
        const blob=await response.blob();
        console.log("Certificate size:",blob.size);
        const fileURL=URL.createObjectURL(blob);
        document.getElementById("certificateFrame").src=fileURL;
        document.getElementById("certificateModal").style.display="flex";
    }catch(error){
        console.error("Certificate error:",error);
        alert(error.message);
    }
}
function closeCertificate(){
    const frame=document.getElementById("certificateFrame");
    const modal=document.getElementById("certificateModal");
    const fileURL=frame.src;
    frame.src="";
    modal.style.display="none";
    if(fileURL.startsWith("blob:")){
        URL.revokeObjectURL(fileURL);
    }
}
async function loadAdmins(){
    if(!isSuperAdmin) return;
    const container=document.getElementById("adminList");
    container.textContent="Loading...";
    try{
        const admins=await apiRequest("/admins");
        container.innerHTML=admins.map(admin=>`
            <div class="admin-card">
                <h3>${admin.name}</h3>
                <p>Email: ${admin.email}</p>
                <p>${admin.is_super_admin?"Super Admin":"Admin"}</p>
                <button class="view-btn" onclick="viewAdminDetails(${admin.id})">
                    View Details
                </button>
                <div id="admin-details-${admin.id}" style="display:none;">
                    <p><strong>Admin ID:</strong> ${admin.id}</p>
                    <p><strong>Name:</strong> ${admin.name}</p>
                    <p><strong>Email:</strong> ${admin.email}</p>
                    <p><strong>Role:</strong> ${admin.role}</p>
                    <p><strong>Account Type:</strong> ${admin.is_super_admin?"Super Admin":"Regular Admin"}</p>
                </div>
            </div>
        `).join("");
    }catch(error){
        container.textContent=error.message;
    }
}
function viewAdminDetails(id){
    const details=document.getElementById(`admin-details-${id}`);
    details.style.display=details.style.display==="none"?"block":"none";
}
const adminForm=document.getElementById("adminForm");
if(adminForm&&isSuperAdmin){
    adminForm.addEventListener("submit",async function(e){
        e.preventDefault();
        const adminData={
            name:document.getElementById("newAdminName").value,
            email:document.getElementById("newAdminEmail").value,
            password:document.getElementById("newAdminPassword").value
        };
        try{
            await apiRequest("/admins",{
                method:"POST",
                headers:{"Content-Type":"application/json"},
                body:JSON.stringify(adminData)
            });
            document.getElementById("doctorSuccessTitle").textContent="Success!";
            document.querySelector("#doctorSuccessModal .success-icon").textContent="✓";
            document.getElementById("doctorSuccessMessage").textContent=
                "New admin created successfully!";
            document.getElementById("doctorSuccessModal").style.display="flex";
            adminForm.reset();
            await loadAdmins();
        }catch(error){
            const message=error.message.toLowerCase();
            const alreadyRegistered=message.includes("email");
            document.getElementById("doctorSuccessTitle").textContent=
                alreadyRegistered?"Email Already Registered":"Error";
            document.querySelector("#doctorSuccessModal .success-icon").textContent=
                alreadyRegistered?"!":"×";
            document.getElementById("doctorSuccessMessage").textContent=
                alreadyRegistered
                ?"This email address is already registered. Please use another email."
                :error.message;
            document.getElementById("doctorSuccessModal").style.display="flex";
        }
    });
}
async function loadProfile(){
    const container=document.getElementById("profileDetails");
    try{
        const profile=await apiRequest("/users/me");
        const accountRole=profile.is_super_admin?"Super Admin":"Admin";
        container.innerHTML=`
            <div class="profile-info">
                <div class="profile-photo-section">
                    <img id="profileImage" src="" alt="Profile Photo">
                    <h2>${profile.name||"Admin"}</h2>
                    <p>${accountRole}</p>
                    <input type="file" id="profilePhotoInput" accept=".jpg,.jpeg,.png" hidden>
                    <button type="button" onclick="document.getElementById('profilePhotoInput').click()">
                        Change Photo
                    </button>
                </div>
                <h2>Personal Information</h2>
                <label>Full Name</label>
                <input type="text" id="profileName" value="${profile.name||""}">
                <label>Email Address</label>
                <input type="email" id="profileEmail" value="${profile.email||""}">
                <label>Phone Number</label>
                <input type="tel" id="profilePhone" value="${profile.phone_number||""}">
                <label>Date of Birth</label>
                <input type="date" id="profileDOB" value="${profile.date_of_birth||""}">
                <h2 style="margin-top:30px;">Account Information</h2>
                <label>Account ID</label>
                <input type="text" value="${profile.id}" disabled>
                <label>Account Role</label>
                <input type="text" value="${accountRole}" disabled>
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
        document.getElementById("profilePhotoInput").addEventListener("change",uploadProfilePhoto);
    }catch(error){
        container.textContent=error.message;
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
    const otp=document.getElementById("disableOTP").value.trim();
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
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({
                name,
                email,
                phone_number:phone_number||null,
                date_of_birth:date_of_birth||null
            })
        });
        localStorage.setItem("user",JSON.stringify(updatedUser));
        document.getElementById("adminName").textContent=updatedUser.name||"Admin";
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
loadDashboard();