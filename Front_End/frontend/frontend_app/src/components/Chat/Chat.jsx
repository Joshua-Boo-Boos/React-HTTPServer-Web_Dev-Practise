import { useState, useEffect } from 'react'
import './Chat.css'
import Navbar from '../Navbar/Navbar';

function Chat() {
  const [chatLog, setChatLog] = useState([]);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);
  const getMessagesUpdateTime = 1000;
  const updateChatLog = (messagesObject) => {
    const newMessageLog = []
    for (const key in messagesObject) {
      newMessageLog.push(messagesObject[key]);
    };
    setChatLog(newMessageLog);
  }
  const getMessages = () => {
    const getMessagesAPI = "https://188.74.112.126:8001/api/chat/getMessages";
    const headers = new Headers();
    headers.append('Content-Type', 'application/json');
    
    fetch(getMessagesAPI)
      .then(response => {
        if (!response.ok) {
          throw new Error(`Error: ${response.error}`);
        }
        return response.json()
      }).then(messagesObject => {
        updateChatLog(messagesObject);
      })
  }
  useEffect( () => {
    const intervalId = setInterval( () => {
      if (loggedIn) {
        getMessages();
      };
    }, getMessagesUpdateTime)
    return () => clearInterval(intervalId);
  }, [loggedIn]);
  const submitMessage = () => {
    if (loggedIn) {
      const messageAPI = "https://188.74.112.126:8001/api/chat/submitMessage";
      if (message.length > 100) {
        const newMessage = message.slice(0, 100);
        setMessage(newMessage);
      }
      const data = { "username": username, "message": message };
      const jsonData = JSON.stringify(data);
      const headers = new Headers();
      headers.append('Content-Type', 'application/json');

      fetch(messageAPI, {
        method: "post",
        headers: {
          'Content-Type': 'application/json'
        },
        body: jsonData
      }).then(response => {
        if (!response.ok) {
          throw new Error(response.status);
        }
        setMessage('');
        return response.json();
      }).then((responseData) => {
        console.log('Response Data:', responseData);
      }).catch((error) => {
        console.error('An error occured:', error);
      })
    }
  }
  const submitLoginDetails = () => {
    const loginAPI = "https://188.74.112.126:8001/api/chat/submitLogin";
    const data = { username: username, password: password };
    const jsonData = JSON.stringify(data);
    const headers = new Headers();
    headers.append('Content-Type', 'application/json');

    fetch(loginAPI, {
      method: "post",
      headers: {
        'Content-Type': 'application/json'
      },
      body: jsonData
    }).then(response => {
      if (!response.ok) {
        alert(response.status);
        throw new Error(response.status);
      }
      return response.json();
    }).then(responseData => {
      if (responseData["loginSuccess"] == true) {
        console.log('Login Success');
        setLoggedIn(true);
      }
    })
  }
  return (
    <>
      <Navbar />
      <div className="main-container">
        <div className="login-details">
          <form action={submitLoginDetails} className="login-information-form">
            <input disabled={loggedIn ? true : false} onChange={(e) => setUsername(e.target.value)} type="text" className="username-chat" placeholder='Username:'/>
            <input disabled={loggedIn ? true : false} onChange={(e) => setPassword(e.target.value)} type="password" className="password-chat" placeholder='Password:'/>
            <button disabled={loggedIn ? true : false} type='submit' className="submit-login">Submit Login Details</button>
          </form>
          <button disabled={loggedIn ? false : true} onClick={() => {setLoggedIn(false); setUsername(''); setPassword('');}} className="submit-login">Logout</button>
        </div>
        <h1>Secure Chat</h1>
        <div className="card">
          <div className="all-messages">
            <textarea value={chatLog.join('\n')} name="chat-messages-textarea" id="chat-messages-textarea-id" className="chat-messages" readOnly={true} />
          </div>
          <div className="input-submit">
            <input value={message} id="input-text-field" type="text" className="input-text" placeholder='Enter your message here!' onChange={(e) => setMessage(e.target.value)} />
            <button disabled={loggedIn ? false : true} onClick={() => submitMessage({message})}>
              Submit Message!
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

export default Chat
