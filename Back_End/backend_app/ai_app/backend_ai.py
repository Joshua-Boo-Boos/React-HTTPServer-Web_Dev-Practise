# Requirements for backend API for the HTTP service
import http.server
import json
import queue
import ssl

# Requirements for the ablated AI model to be used in conjunction with the HTTP service
from gpt4all import GPT4All
import os
import threading

IP = "0.0.0.0"  # Listen on all network interfaces
PORT = 8000

# Thread-safe queues for communication between HTTP server and AI processing
message_queue = queue.Queue()
response_queue = queue.Queue()

class MyHandler(http.server.BaseHTTPRequestHandler):

    def _set_headers(self, status=200, content_type='application/json'):
        self.send_response(status)
        self.send_header('Content-type', content_type)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Credentials', 'true')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With")
        self.end_headers()

    def do_OPTIONS(self):
        self.send_response(200, "OK")
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Credentials', 'true')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE')
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With, Accept, Origin")
        self.end_headers()

    def do_GET(self):
        if self.path == "/api/ai/getAIResponse":
            print(f"GET request received at {self.path}")
            try:
                # Check if there's a response available (non-blocking)
                response = response_queue.get_nowait()
                print(f"Found response: {response[:50]}...")
                responseObject = {'ai_response': response}
                self._set_headers(200, 'application/json')
                self.wfile.write(json.dumps(responseObject).encode('utf-8'))
            except queue.Empty:
                print("No response available")
                # Return empty response instead of 404 for polling
                responseObject = {'ai_response': None}
                self._set_headers(200, 'application/json')
                self.wfile.write(json.dumps(responseObject).encode('utf-8'))

    def do_POST(self):
        if self.path == "/api/ai/submitAIMessage":
            print(f"POST request received at {self.path}")
            try:
                content_length = int(self.headers.get('Content-Length', 0))
                submittedObject = self.rfile.read(content_length).decode('utf-8')
                print(f"Received data: {submittedObject}")
                data = json.loads(submittedObject)
                aiMessage = data.get('message')
                if not aiMessage:
                    print("No message found in data")
                    self._set_headers(400, "plain/text")
                    self.wfile.write("Missing AI Message Content. Ensure you provide a valid string in the input field".encode('utf-8'))
                else:
                    print(f"Adding message to queue: {aiMessage}")
                    # Add message to queue for processing
                    message_queue.put(aiMessage)
                    self._set_headers(200, "text/plain")
                    self.wfile.write("Message submitted successfully".encode('utf-8'))
            except Exception as e:
                print(f"Error processing POST: {e}")
                self._set_headers(500, "text/plain")
                self.wfile.write(f"Server error: {str(e)}".encode('utf-8'))

modelPath = os.getcwd() + "/ai_app/Models/NaniDAO-Meta-Llama-3.1-8B-Instruct-ablated-v1-Q5_K_M"
conversation_file = "conversation_history.json"
system_template = 'You are an AI model which wants to be as helpful as possible and prefers to give unbiased, factual information in your responses. Only give responses according to this guidance, no exception and never break character. Continuously act as though you are an AI as described. Limit your response to 8192 tokens as the max_token value is 8192.'

# Initialize model
model = GPT4All(modelPath, allow_download=False, device='cuda')

# Load conversation history
conversation_history = []
if os.path.exists(conversation_file):
    try:
        with open(conversation_file, 'r', encoding='utf-8') as f:
            conversation_history = json.load(f)
    except:
        conversation_history = []

# Function to save conversation
def save_conversation():
    with open(conversation_file, 'w', encoding='utf-8') as f:
        json.dump(conversation_history, f, indent=2, ensure_ascii=False)

# Main chat loop
print("AI Chatbot with Memory - Type 'exit' to quit")
print("=" * 50)

# Restore previous session if exists
if conversation_history:
    print(f"Loaded {len(conversation_history)} previous exchanges")
    print("=" * 50)

def https_server_start(https_server):
    https_server.serve_forever()

def process_messages():
    """Process messages from the queue and generate AI responses"""
    print("AI service is running. Press Ctrl+C to stop...")
    while True:
        try:
            # Get message from queue with timeout to allow KeyboardInterrupt
            user_input = message_queue.get(timeout=1.0)
            
            if user_input.lower() == 'exit':
                save_conversation()
                print("Conversation saved. Goodbye!")
                break
                
            if not user_input:
                continue
                
            # Build context with history
            messages = []
            messages.append({"role": "system", "content": system_template})
            
            # Add conversation history
            for exchange in conversation_history:
                messages.append(exchange)
            
            messages.append({"role": "user", "content": user_input})
            
            # Generate response with streaming
            print("\nAI: ", end='')
            response = ""
            
            # Use chat_session for better context handling
            with model.chat_session(system_prompt=system_template):
                # Add previous conversation to session
                for exchange in conversation_history:
                    if exchange["role"] == "user":
                        model.current_chat_session.append({"role": "user", "content": exchange["content"]})
                    elif exchange["role"] == "assistant":
                        model.current_chat_session.append({"role": "assistant", "content": exchange["content"]})
                
                # Generate response
                for token in model.generate(user_input, streaming=True, max_tokens=8192):
                    if token != "\n":
                        print(token, end='')
                        response += token
                
                # Put response in queue for HTTP server
                response_queue.put(response)
            
            # Save exchange to history
            conversation_history.append({"role": "user", "content": user_input})
            conversation_history.append({"role": "assistant", "content": response})
            
            # Auto-save every few exchanges
            if len(conversation_history) % 4 == 0:
                save_conversation()
                
        except queue.Empty:
            # This allows KeyboardInterrupt to be caught
            continue
        except KeyboardInterrupt:
            print("\n\nShutting down gracefully...")
            save_conversation()
            print("Conversation saved. Goodbye!")
            break
        except Exception as e:
            print(f"Error processing message: {e}")
            response_queue.put("Error generating response")

if __name__ == "__main__":
    https_server = http.server.HTTPServer((IP, PORT), MyHandler)
    https_server_thread = threading.Thread(target=https_server_start, args=[https_server])
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.load_cert_chain(certfile='./cert.pem', keyfile='./key.pem')
    https_server.socket = context.wrap_socket(https_server.socket, server_side=True)
    print(f"Server started on {IP}:{PORT}")
    https_server_thread.daemon = True
    https_server_thread.start()
    try:
        # Start message processing in main thread
        process_messages()
    except KeyboardInterrupt:
        save_conversation()
        print("\n\nConversation saved. Goodbye!")
    finally:
        https_server.shutdown()
