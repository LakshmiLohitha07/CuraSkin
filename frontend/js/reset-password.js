const API_URL="https://curaskin.onrender.com";
const params=new URLSearchParams(window.location.search);
const token=params.get("token");
const form=document.getElementById("reset-form");
const message=document.getElementById("message");
form.addEventListener("submit",async function(event){
    event.preventDefault();
    const password=document.getElementById("password").value;
    const confirmPassword=document.getElementById("confirm-password").value;
    if(password.length<8){
        message.textContent="Password must contain at least 8 characters.";
        return;
    }
    if(password!==confirmPassword){
        message.textContent="Passwords do not match.";
        return;
    }
    if(!token){
        message.textContent="Invalid or missing reset link.";
        return;
    }
    try{
        const response=await fetch(`${API_URL}/users/reset-password`,{
            method:"POST",
            headers:{
                "Content-Type":"application/json"
            },
            body:JSON.stringify({
                token:token,
                password:password
            })
        });
        const data=await response.json();
        if(response.ok){
            alert("Password reset successfully! Please login with your new password.");
            window.location.href="index.html";
        }else{
            message.textContent=data.detail||"Password reset failed.";
        }
    }catch(error){
        message.textContent="Unable to connect to the server.";
    }
});
document.querySelectorAll(".toggle-password").forEach(button=>{
    button.addEventListener("click",function(){
        const input=document.getElementById(this.dataset.target);

        if(input.type==="password"){
            input.type="text";
            this.setAttribute("aria-label","Hide password");
        }else{
            input.type="password";
            this.setAttribute("aria-label","Show password");
        }
    });
});