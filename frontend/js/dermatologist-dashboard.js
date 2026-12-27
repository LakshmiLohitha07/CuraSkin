const API_URL = "http://127.0.0.1:8000";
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
async function updateStatus(id, newStatus) {
    try {
        await apiRequest(`/appointments/${id}/status?new_status=${newStatus}`, {
            method: "PATCH"
        });

        alert("Appointment status updated successfully!");
        loadAppointments();
    } catch (error) {
        alert(error.message);
    }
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
async function respondToReschedule(id, action) {
    try {
        await apiRequest(`/appointments/${id}/reschedule-response`, {
            method: "PATCH",
            body: JSON.stringify({ action: action })
        });
        alert("Reschedule request processed successfully!");
        loadAppointments();
    } catch (error) {
        alert(error.message);
    }
}
loadAppointments();