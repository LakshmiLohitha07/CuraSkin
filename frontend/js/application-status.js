const user = JSON.parse(localStorage.getItem("user") || "{}");
if (!localStorage.getItem("access_token") || user.role !== "dermatologist") {
    window.location.href = "../index.html";
}
document.getElementById("doctorName").textContent = user.name || "Doctor";
const badge = document.getElementById("statusBadge");
if (user.verification_status === "rejected") {
    badge.textContent = "Application Rejected";
    badge.style.background = "#fde8e8";
    badge.style.color = "#c0392b";
} else {
    badge.textContent = "Pending Verification";
}
document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    window.location.href = "../index.html";
});