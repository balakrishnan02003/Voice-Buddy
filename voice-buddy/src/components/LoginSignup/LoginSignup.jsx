import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "./LoginSignup.css";

// Import assets
import personIcon from "../../Assets/person.png";
import emailIcon from "../../Assets/email.png";
import passwordIcon from "../../Assets/password.png";
import logo from "../../Assets/logo.png";

const LoginSignup = () => {
  const [activeTab, setActiveTab] = useState("Sign Up");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { user, signup, login } = useAuth();

  // Already signed in, or just signed in
  useEffect(() => {
    if (user) navigate("/chat", { replace: true });
  }, [user, navigate]);

  // Reset form when tab changes
  useEffect(() => {
    // Reset form data and messages when changing tabs
    setName("");
    setEmail("");
    setPassword("");
    setError("");
  }, [activeTab]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!email) return setError("Please enter your email address.");
    if (!password) return setError("Please enter your password.");

    try {
      if (activeTab === "Sign Up") await signup({ name, email, password });
      else await login({ email, password });
    } catch (error) {
      setError(error.message);
    }
  };

  return (
    <div className="login-page">
    <div className="container">
      {/* Logo and App Name */}
      <div className="logo-container">
        <img src={logo} alt="VoiceBuddy Logo" />
        <h2 className="app-name">VoiceBuddy</h2>
      </div>

      {/* Title */}
      <h2 className="title">{activeTab}</h2>
      <div className="underline"></div>

      {/* Status Messages */}
      <div className="message-container">
        {error && <div className="message error">{error}</div>}
      </div>

      <form onSubmit={handleSubmit} noValidate>
      {/* Input Fields */}
      <div className="inputs">
        {activeTab === "Sign Up" && (
          <div className="input">
            <img src={personIcon} alt="Person" />
            <input 
              type="text" 
              placeholder="Name" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
            />
          </div>
        )}
        
        <div className="input">
          <img src={emailIcon} alt="Email" />
          <input 
            type="email" 
            placeholder="Email Address" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
          />
        </div>
        
        <div className="input">
          <img src={passwordIcon} alt="Password" />
          <input 
            type="password" 
            placeholder="Password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
          />
        </div>
      </div>

      {/* Tab Buttons */}
      <div className="button-container">
        <button 
          type="button"
          className={activeTab === "Sign Up" ? "button active" : "button"} 
          onClick={() => setActiveTab("Sign Up")}
        >
          Sign Up
        </button>
        <button 
          type="button"
          className={activeTab === "Login" ? "button active" : "button"} 
          onClick={() => setActiveTab("Login")}
        >
          Login
        </button>
      </div>

      {/* Action Button */}
      <button type="submit" className="login-action-button">
        {activeTab}
      </button>

      </form>
    </div>
    </div>
  );
};

export default LoginSignup;