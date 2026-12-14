import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import LoginSignup from "./components/LoginSignup/LoginSignup";
import ChatPage from "./components/ChatPage/ChatPage";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import ContextProvider from "./context/ContextFile";

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LoginSignup />} />
          <Route
            path="/chat"
            element={
              <ProtectedRoute>
                {/* Mounted only while signed in, so chat state is dropped on logout */}
                <ContextProvider>
                  <ChatPage />
                </ContextProvider>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
