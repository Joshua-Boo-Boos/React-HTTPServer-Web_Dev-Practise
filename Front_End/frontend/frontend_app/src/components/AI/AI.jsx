import { useState, useEffect } from 'react'
import './AI.css'
import Navbar from '../Navbar/Navbar';

function AI() {
  const [input, setInput] = useState('')
  const [aiResponse, setAiResponse] = useState('');
  const [aiResponseReceived, setAiResponseReceived] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const updateTime = 1000;
  
  const submitInput = (input_text) => {
    if (!input_text.trim()) return;
    
    setIsLoading(true);
    setAiResponse('');
    setAiResponseReceived(false);
    
    const submitMessageAPIURL = 'https://188.74.112.126:8000/api/ai/submitAIMessage';
    const messageObject = {'message': input_text};
    
    fetch(submitMessageAPIURL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(messageObject)
    })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.text();
    })
    .then((responseData) => {
      console.log('Message submitted:', responseData);
      setInput(''); // Clear input after submission
    })
    .catch((error) => {
      console.error('Error submitting message:', error);
      setIsLoading(false);
    });
  }
  
  const getAIResponse = () => {
    if (!isLoading) return;
    
    const getMessageAPIURL = 'https://188.74.112.126:8000/api/ai/getAIResponse';
    fetch(getMessageAPIURL)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then((responseData) => {
        if (responseData.ai_response && responseData.ai_response !== null) {
          setAiResponse(responseData.ai_response);
          setAiResponseReceived(true);
          setIsLoading(false);
        }
      })
      .catch((error) => {
        console.error('Error getting AI response:', error);
        setIsLoading(false);
      });
  }
  
  useEffect(() => {
    if (isLoading) {
      const intervalId = setInterval(() => {
        getAIResponse();
      }, updateTime);
      return () => clearInterval(intervalId);
    }
  }, [isLoading]);
  
  return (
    <>
    <Navbar />
    <div className="app-container">
      <h1>Interactable AI</h1>
      <div className="card">
        <textarea 
          value={aiResponse} 
          disabled={true} 
          name="output_ai_text" 
          id="textarea_ai" 
          className="output-ai-text"
          placeholder={isLoading ? "AI is thinking..." : "AI response will appear here..."}
        />
        <div className="input-markup">
          <input 
            value={input} 
            placeholder='Enter message for AI here' 
            onChange={(e) => setInput(e.target.value)} 
            type="text" 
            className="ai_input"
            disabled={isLoading}
          />
          <button 
            onClick={() => submitInput(input)} 
            disabled={isLoading || !input.trim()}
          >
            {isLoading ? 'Processing...' : 'Submit Message'}
          </button>
        </div>
      </div>
    </div>
    </>
  )
}

export default AI
