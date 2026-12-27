const API_URL="http://127.0.0.1:8000";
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
async function updateDoctor(id,action){
    if(!confirm(`Are you sure you want to ${action} this application?`)) return;
    try{
        await apiRequest(`/dermatologists/${id}/${action}`,{
            method:"PATCH"
        });
        alert(`Dermatologist ${action}d successfully.`);
        loadDermatologists();
        loadDashboard();
    }catch(error){
        alert(error.message);
    }
}
async function viewCertificate(id){
    try{
        const response=await fetch(
            `${API_URL}/dermatologists/${id}/certificate`,
            {headers:{"Authorization":`Bearer ${token}`}}
        );
        if(!response.ok){
            const data=await response.json();
            throw new Error(data.detail||"Unable to open certificate");
        }
        const blob=await response.blob();
        const fileURL=URL.createObjectURL(blob);
        window.open(fileURL,"_blank");
    }catch(error){
        alert(error.message);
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
            alert("New admin created successfully.");
            adminForm.reset();
            await loadAdmins();
        }catch(error){
            alert(error.message);
        }
    });
}
loadDashboard();