import React, { useState } from "react";
import { GoogleGenerativeAI } from "@google/generative-ai";
import "./App.css"; // Import CSS

const genAI = new GoogleGenerativeAI("AIzaSyDIUHoOrH3R44JIuLIOv60eJ643CKYEZdU");

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const fetchHistory = () => {
    fetch("http://localhost:8080/get")
      .then((res) => res.json())
      .then((data) => {
        const cleaned = data.map((msg) => ({
          ...msg,
          geminidata: msg.geminidata.replace(/[\n\*]/g, " ").trim(),
        }));
        setMessages(cleaned);
        setShowHistory(true);
      })
      .catch((err) => console.error("Error fetching history:", err));
  };

  
  const toggleHistory = () => {
    if (!showHistory) {
      fetchHistory();
    } else {
      setShowHistory(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim()) return;

    setMessages((prev) => [...prev, { role: "user", text: input }]);

    try {
      const result = await model.generateContent(input);
      const response = await result.response.text();
      const cleanedResponse = response.replace(/[\n\*]/g, " ").trim();

      setMessages((prev) => [...prev, { role: "bot", text: cleanedResponse }]);

      await fetch("http://localhost:8080/post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userdata: input, geminidata: cleanedResponse }),
      });
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: "Error: " + error.message },
      ]);
    }
    setInput("");
  };

  
  const deleteMessage = async (id) => {
    try {
      await fetch(`http://localhost:8080/delete/${id}`, { method: "DELETE" });
      setMessages((prev) => prev.filter((msg) => msg.id !== id));
    } catch (err) {
      console.error("Error deleting message:", err);
    }
  };

  return (
    <div className="app-container">
      <h2>API FRONTEND</h2>

     
      <button className="history-btn" onClick={toggleHistory}>
        {showHistory ? "Hide History" : "Show History"}
      </button>

      {showHistory && (
        <div className="history-box">
          {messages.map((msg, i) => (
            <div key={msg.id || i} className="history-item">
              {msg.userdata ? (
                <p>
                  <b>You:</b> {msg.userdata}
                </p>
              ) : (
                <p>
                  <b>You:</b> {msg.role === "user" ? msg.text : ""}
                </p>
              )}
              {msg.geminidata || msg.role === "bot" ? (
                <p>
                  <b>Gemini:</b> {msg.geminidata || msg.text}
                </p>
              ) : null}

             
              {msg.id && (
                <button
                  className="delete-btn"
                  onClick={() => deleteMessage(msg.id)}
                >
                  Delete
                </button>
              )}
              <hr />
            </div>
          ))}
        </div>
      )}

      
      <div className="input-box">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          placeholder="Type a message..."
        />
        <button className="send-btn" onClick={sendMessage}>

          Send Message
        </button>
      </div>
    </div>
  );
}

export default App;
