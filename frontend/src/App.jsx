import { useEffect, useRef, useState } from 'react';
import axios from 'axios';

function App() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [caption, setCaption] = useState("");
  const [loading, setLoading] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    // Start webcam stream
    navigator.mediaDevices.getUserMedia({ 
      video: { 
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: 'environment' 
      } 
    }).then(stream => {
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    }).catch(err => {
      console.error("Camera error:", err);
    });

    // Start polling for frames every 7 seconds
    intervalRef.current = setInterval(captureAndSendFrame, 7000);
    
    // Capture first frame after 1 second
    setTimeout(captureAndSendFrame, 1000);
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const captureAndSendFrame = async () => {
    if (!videoRef.current || !canvasRef.current || loading) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    // Check if video is ready
    if (video.videoWidth === 0 || video.videoHeight === 0) return;

    const ctx = canvas.getContext("2d");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(async (blob) => {
      if (!blob) return;

      const formData = new FormData();
      formData.append("file", blob, "frame.jpg");

      setLoading(true);
      try {
        console.log("Sending request to backend...");
        const res = await axios.post("http://localhost:8000/caption", formData, {
          timeout: 30000 // 30 second timeout
        });
        console.log("Backend response:", res.data);
        const captionText = res.data.caption;
        setCaption(captionText);

        // Speak the caption
        const synth = window.speechSynthesis;
        synth.cancel(); // Cancel any ongoing speech
        const utter = new SpeechSynthesisUtterance("I see " + captionText);
        utter.rate = 0.9;
        utter.volume = 1.0;
        synth.speak(utter);
        
      } catch (err) {
        console.error("❌ Error: ", err);
        setCaption("Error: Could not analyze image");
      } finally {
        setLoading(false);
      }
    }, "image/jpeg", 0.95);
  };

  return (
    <div style={{ 
      padding: '2rem', 
      textAlign: 'center',
      backgroundColor: '#000',
      color: '#fff',
      minHeight: '100vh',
      fontFamily: 'Arial, sans-serif'
    }}>
      <h1 style={{ marginBottom: '2rem', color: '#4a9eff' }}>
        Echo-Vision Assistant
      </h1>
      
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        style={{ 
          width: '90%', 
          maxWidth: '800px',
          borderRadius: '10px',
          boxShadow: '0 4px 20px rgba(74, 158, 255, 0.3)'
        }} 
      />
      
      <canvas 
        ref={canvasRef} 
        style={{ display: 'none' }} 
      />
      
      <div style={{ 
        marginTop: '2rem',
        padding: '1.5rem',
        backgroundColor: '#1a1a1a',
        borderRadius: '10px',
        maxWidth: '800px',
        margin: '2rem auto 0',
        minHeight: '80px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        {loading ? (
          <p style={{ 
            fontSize: '1.2rem', 
            color: '#ff9800',
            margin: 0 
          }}>
            🔄 Analyzing...
          </p>
        ) : caption ? (
          <p style={{ 
            fontSize: '1.3rem', 
            color: '#e0e0e0',
            margin: 0,
            lineHeight: '1.5'
          }}>
            🧠 {caption}
          </p>
        ) : (
          <p style={{ 
            fontSize: '1.1rem', 
            color: '#888',
            margin: 0 
          }}>
            Waiting for first analysis...
          </p>
        )}
      </div>
      
      <p style={{ 
        marginTop: '1rem', 
        color: '#888',
        fontSize: '0.9rem'
      }}>
        New caption every 7 seconds
      </p>
    </div>
  );
}

export default App;