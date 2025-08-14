import React from 'react';
import './Navbar.css';

const Navbar = () => {
    return (
        <nav className="navbar">
            <div className="href-container">
                <a href="/" className="index_app_a">Index</a>
                <a href="/ai" className="ai_app_a">AI App</a>
                <a href="/chat" className="chat_app_a">Chat App</a>
                <a href="/game" className="game_app_a">Game App</a>
                <a href="/sudoku" className="sudoku_app_a">Sudoku App</a>
            </div>
        </nav>
    );
};

export default Navbar;