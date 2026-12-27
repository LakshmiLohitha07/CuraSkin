const API_URL="http://127.0.0.1:8000";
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
        const recent=document.getElementById("recentPredictions");
        if(history.length===0){
            recent.textContent="No predictions yet.";
        }else{
            recent.innerHTML=history.slice(-3).reverse().map(item=>`
                <div class="history-item">
                    <h3>${item.predicted_disease||"Prediction unavailable"}</h3>
                    <p>Confidence: ${item.confidence!=null?(item.confidence*100).toFixed(2)+"%":"N/A"}</p>
                </div>
            `).join("");
        }
    }catch(error){
        console.error("Dashboard loading error:",error);
    }
}
document.getElementById("predictionForm").addEventListener("submit",async function(e){
    e.preventDefault();
    const image=document.getElementById("skinImage").files[0];
    const result=document.getElementById("predictionResult");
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
            <div class="content-card">
                <h2>Prediction Result</h2>
                <h3>${data.predicted_disease}</h3>
                <p>Confidence: ${(data.confidence*100).toFixed(2)}%</p>
                <p>${data.disclaaimer}</p>
            </div>
        `;
        document.getElementById("skinImage").value="";
        loadDashboard();
    }catch(error){
        result.textContent=error.message;
    }finally{
        button.disabled=false;
        button.textContent="Upload and Predict";
    }
});
async function loadHistory(){
    const container=document.getElementById("historyList");
    container.textContent="Loading...";
    try{
        const history=await apiRequest("/predictions/history");
        if(history.length===0){
            container.textContent="No prediction history available.";
            return;
        }

        container.innerHTML=history.map(item=>`
            <div class="history-item">
                <h3>${item.predicted_disease||"Prediction unavailable"}</h3>
                <p>Confidence: ${item.confidence!=null?(item.confidence*100).toFixed(2)+"%":"N/A"}</p>
                <button onclick="viewPredictionImage(${item.id})">View Image</button>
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
        if(!response.ok) throw new Error("Unable to load image");
        const blob=await response.blob();
        const imageURL=URL.createObjectURL(blob);
        window.open(imageURL,"_blank");
    }catch(error){
        alert(error.message);
    }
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
                <p>${doctor.clinic_name||"Clinic not available"}</p
                <label>Choose Appointment Date and Time</label>
                <input type="datetime-local" id="date-${doctor.id}">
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
    const selectedDate=dateInput.value
    if(!selectedDate){
        alert("Please select an appointment date and time.");
        return;
    }
    const appointmentDate=new Date(selectedDate);
    if(appointmentDate<=new Date()){
        alert("Please select a future date and time.");
        return;
    }
    try{
        const data=await apiRequest("/appointments/book",{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({
                dermatologist_id:doctorId,
                appointment_date:appointmentDate.toISOString()
            })
        });
        alert("Appointment booked successfully! Your appointment is pending confirmation.");
        dateInput.value="";
        loadAppointments();
        loadDashboard();
    }catch(error){
        alert(error.message);
    }
}
async function loadAppointments(){
    const container=document.getElementById("appointmentList");
    container.textContent="Loading...";
    try{
        const appointments=await apiRequest("/appointments/my-appointments");
        if(appointments.length===0){
            container.textContent="You have no appointments yet.";
            return;
        }
        container.innerHTML=appointments.map(item=>`
            <div class="history-item">
                <h3>Appointment #${item.id}</h3>
                <p>Date: ${new Date(item.appointment_date).toLocaleString("en-IN",{
                    dateStyle:"medium",
                    timeStyle:"short"
                })}</p>
                <p>Status: ${item.status}</p>

                ${item.status==="reschedule_requested"?`
                    <p><strong>Proposed Date:</strong> ${new Date(item.proposed_date).toLocaleString("en-IN",{
                        dateStyle:"medium",
                        timeStyle:"short"
                    })}</p>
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
async function cancelAppointment(id){
    if(!confirm("Are you sure you want to cancel this appointment?")) return;
    try{
        await apiRequest(`/appointments/${id}/cancel`,{
            method:"PATCH"
        });
        alert("Appointment cancelled successfully.");
        loadAppointments();
        loadDashboard();
    }catch(error){
        alert(error.message);
    }
}
async function rescheduleAppointment(id){
    const selectedDate=prompt("Enter new appointment date and time (YYYY-MM-DDTHH:MM):");
    if(!selectedDate) return;
    const proposedDate=new Date(selectedDate);
    if(isNaN(proposedDate.getTime())||proposedDate<=new Date()){
        alert("Please enter a valid future date and time.");
        return;
    }
    try{
        await apiRequest(`/appointments/${id}/reschedule`,{
            method:"PATCH",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({
                proposed_date:proposedDate.toISOString()
            })
        });
        alert("Reschedule request sent successfully.");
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
loadDashboard();