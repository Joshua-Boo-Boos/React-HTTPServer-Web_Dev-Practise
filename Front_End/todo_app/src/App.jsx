import { BrowserRouter, Routes, Route } from 'react-router-dom'
import ToDoComponent from './components/todocomponent/ToDoComponent.jsx'
import './App.css'

function App() {
  return(
    <BrowserRouter>
      <Routes>
        <Route path="/todo" exact element={<ToDoComponent />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App
