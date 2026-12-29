const API_URL="https://curaskin.onrender.com";
const forgotForm=document.getElementById("forgot-password-form");
forgotForm.addEventListener("submit",async function(e){
    e.preventDefault();
    const email=document.getElementById("email").value;
    const message=document.getElementById("message");
    const resetBtn=document.getElementById("resetBtn");
    resetBtn.disabled=true;
    resetBtn.textContent="Sending...";
    message.textContent="";
    try{
        const response=await fetch(`${API_URL}/users/forgot-password`,{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({email})
        });
        const data=await response.json();
        if(!response.ok){
            throw new Error(data.detail||"Unable to send reset link.");
        }
        message.style.color="green";
        message.textContent=data.message;
    }catch(error){
        message.style.color="red";
        message.textContent=error.message;
    }finally{
        resetBtn.disabled=false;
        resetBtn.textContent="Send Reset Link";
    }
});