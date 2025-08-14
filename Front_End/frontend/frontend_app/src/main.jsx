import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import AI from './components/AI/AI.jsx'
import Chat from './components/Chat/Chat.jsx'
import Game from './components/Game/Game.jsx'
import Sudoku from './components/Sudoku/Sudoku.jsx'
import Navbar from './components/Navbar/Navbar.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navbar />} />
        <Route path="/ai" element={<AI />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/game" element={<Game />} />
        <Route path="/sudoku" element={<Sudoku />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
