const API_URL="https://curaskin.onrender.com";
const loginForm=document.getElementById("login-form");
console.log("Login form found:",loginForm);
function redirectUser(user){
    if(user.role==="patient"){
        window.location.href="/patient/dashboard.html";}
    else if(user.role==="dermatologist"){
        if(user.verification_status==="approved"){
            window.location.href="/dermatologist/dashboard.html";
        }else{
            window.location.href="/dermatologist/application-status.html";
        }}
    else if(user.role==="admin"){
        window.location.href="/admin/dashboard.html";
    }
}
function showOTPLogin(token){
    sessionStorage.setItem("two_factor_token",token);
    document.getElementById("login-form").style.display="none";
    document.querySelector(".google-login").style.display="none";
    document.querySelector(".register-link").style.display="none";
    document.getElementById("otp-login-form").style.display="block";
}
async function handleGoogleSignIn(response){
    const message=document.getElementById("message");
    message.textContent="Signing in with Google...";
    message.style.color="#2585c5";
    try{
        const result=await fetch(`${API_URL}/users/google-login`,{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({credential:response.credential})
        });
        const data=await result.json();
        if(!result.ok){
            throw new Error(data.detail||"Google Login failed.");
        }
        if(data.requires_2fa){
            showOTPLogin(data.two_factor_token);
            return;
        }
        localStorage.setItem("access_token",data.access_token);
        localStorage.setItem("user",JSON.stringify(data.user));
        redirectUser(data.user);
    }catch(error){
        message.textContent=error.message;
        message.style.color="red";
    }
}
if(loginForm){
    loginForm.addEventListener("submit",async function(e){
        e.preventDefault();
        const email=document.getElementById("email").value;
        const password=document.getElementById("password").value;
        const message=document.getElementById("message");
        const loginBtn=document.getElementById("loginBtn");
        loginBtn.disabled=true;
        loginBtn.textContent="Signing in...";
        message.textContent="";
        try{
            const response=await fetch(`${API_URL}/users/login`,{
                method:"POST",
                headers:{"Content-Type":"application/json"},
                body:JSON.stringify({email,password})
            });
            const data=await response.json();
            if(!response.ok){
                throw new Error(data.detail||"Login failed");
            }
            if(data.requires_2fa){
                showOTPLogin(data.two_factor_token);
                return;
            }
            localStorage.setItem("access_token",data.access_token);
            localStorage.setItem("user",JSON.stringify(data.user));
            redirectUser(data.user);
        }catch(error){
            message.textContent=error.message;
            message.style.color="red";
        }finally{
            loginBtn.disabled=false;
            loginBtn.textContent="Sign In";
        }
    });
}
const otpLoginForm=document.getElementById("otp-verification-form");
if(otpLoginForm){
    otpLoginForm.addEventListener("submit",async function(e){
        e.preventDefault();
        const otp=document.getElementById("login-otp").value.trim();
        const message=document.getElementById("otp-message");
        const token=sessionStorage.getItem("two_factor_token");
        const button=document.getElementById("verifyOtpBtn");
        message.textContent="";
        button.disabled=true;
        button.textContent="Verifying...";
        try{
            if(!token){
                throw new Error("Login session expired. Please sign in again.");
            }
            const response=await fetch(`${API_URL}/users/2fa/verify-login`,{
                method:"POST",
                headers:{"Content-Type":"application/json"},
                body:JSON.stringify({token,otp})
            });
            const data=await response.json();
            if(!response.ok){
                throw new Error(data.detail||"OTP verification failed.");
            }
            sessionStorage.removeItem("two_factor_token");
            localStorage.setItem("access_token",data.access_token);
            localStorage.setItem("user",JSON.stringify(data.user));
            redirectUser(data.user);
        }catch(error){
            message.textContent=error.message;
            message.style.color="red";
        }finally{
            button.disabled=false;
            button.textContent="Verify Code";
        }
    });
}
const registerForm=document.getElementById("registerForm");
if(registerForm){
    registerForm.addEventListener("submit",async function(e){
        e.preventDefault();
        const role=document.getElementById("role").value;
        const message=document.getElementById("message");
        const registerBtn=document.getElementById("registerBtn");
        const name=document.getElementById("name").value;
        const email=document.getElementById("email").value;
        const password=document.getElementById("password").value;
        let endpoint="/users/register";
        let body;
        if(role==="patient"){
            body=JSON.stringify({name,email,password});
        }else{
            endpoint="/dermatologist/register";
            body=new FormData();
            body.append("name",name);
            body.append("email",email);
            body.append("password",password);
            body.append("medical_registration_number",document.getElementById("medical_registration_number").value);
            body.append("medical_qualification",document.getElementById("medical_qualification").value);
            body.append("clinic_name",document.getElementById("clinic_name").value);
            body.append("certificate",document.getElementById("certificate").files[0]);
        }
        registerBtn.disabled=true;
        registerBtn.textContent="Creating Account...";
        message.textContent="";
        try{
            const headers=role==="patient"?{"Content-Type":"application/json"}:{};
            const response=await fetch(`${API_URL}${endpoint}`,{
                method:"POST",
                headers:headers,
                body:body
            });
            const data=await response.json();
            if(!response.ok){
                throw new Error(data.detail||"Registration failed");
            }
           const popup=document.getElementById("successPopup");
           const successMessage=document.getElementById("successMessage");
            if(role==="patient"){
                successMessage.textContent="Patient account created successfully!";
            }else{
                successMessage.textContent="Application submitted successfully! Please wait for admin verification.";
            }
            popup.style.display="block";
            setTimeout(()=>{
                window.location.href="index.html";
            },2000);
        }catch(error){
            message.textContent=error.message;
            message.style.color="red";
        }finally{
            registerBtn.disabled=false;
            registerBtn.textContent="Create Account";
        }
    });
}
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