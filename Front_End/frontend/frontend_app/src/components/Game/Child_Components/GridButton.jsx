import React from 'react';

function GridButton({ onClick, children, className, playerName, gameState }) {
  const style = {
    width: '60px',
    height: '60px',
    margin: '5px',
    border: '1px solid #ccc',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '16px',
    userSelect: 'none',
    color: playerName === gameState.players[0] ? "White" : playerName === gameState.players[1] ? "Black" : "Gray",
    backgroundColor: (playerName === gameState.players[0] || playerName === gameState.players[1]) ? (playerName === gameState.players[0] ? "Blue" : "Pink") : "Black",
  };

  return (
    <button className={className} style={style} onClick={onClick}>
      {children}
    </button>
  );
}

export default GridButton;
