import { useState, useEffect } from 'react';
import GridButton from './Child_Components/GridButton.jsx';
import Navbar from '../Navbar/Navbar';

function App() {
  const [playerName, setPlayerName] = useState(() => localStorage.getItem('playerName') || '');
  const [playerLocked, setPlayerLocked] = useState(() => localStorage.getItem('playerLocked') === 'true');
  const [playerNumber, setPlayerNumber] = useState(null);
  const [gameState, setGameState] = useState({
    grid: Array(3).fill(null).map(() => Array(3).fill(null)),
    players: [],
    current_turn: null,
    winner: null,
    names_locked: [],
  });
  const [error, setError] = useState('');

  const getGameStateUpdateRate = 1000;

  const lockName = async () => {
    if (!playerName) {
      setError('Name cannot be empty');
      return;
    }
    try {
      const response = await fetch('https://188.74.112.126:8002/api/game/set_name', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: playerName }),
      });
      if (!response.ok) {
        const text = await response.text();
        setError(text);
      } else {
        setPlayerLocked(true);
        localStorage.setItem('playerName', playerName);
        localStorage.setItem('playerLocked', 'true');
        setError('');
        fetchGameState();
      }
    } catch (e) {
      setError('Error setting name');
    }
  };

  const fetchGameState = async () => {
    try {
      const response = await fetch('https://188.74.112.126:8002/api/game/game_state');
      if (response.ok) {
        const data = await response.json();
        setGameState(data);
        if (playerName) {
          const index = data.players.findIndex(
            (p) => p.trim().toLowerCase() === playerName.trim().toLowerCase()
          );
          if (index !== -1) {
            setPlayerNumber(index + 1);
            const locked = data.names_locked.some(
              (name) => name.trim().toLowerCase() === playerName.trim().toLowerCase()
            );
            setPlayerLocked(locked);
            // If player is locked but current_turn is not set, set current_turn to this player
            if (locked && !data.current_turn) {
              data.current_turn = playerName;
            }
            // Fix player number assignment to match player order
            if (data.players.length === 2) {
              if (playerName.trim().toLowerCase() === data.players[0].trim().toLowerCase()) {
                setPlayerNumber(1);
              } else if (playerName.trim().toLowerCase() === data.players[1].trim().toLowerCase()) {
                setPlayerNumber(2);
              }
            }
          } else {
            setPlayerLocked(false);
          }
        } else {
          if (data.names_locked.length < 2) {
            setPlayerLocked(false);
          } else {
            setError('Two players already locked in. Please refresh or try again later.');
          }
        }
      }
    } catch (e) {
      setError('Error fetching game state');
    }
  };

  useEffect(() => {
    fetchGameState();
    const interval = setInterval(fetchGameState, getGameStateUpdateRate);
    return () => clearInterval(interval);
  }, [playerName]);

  useEffect(() => {
    let timer;
    // if (gameState.winner || gameState.current_turn === null) {
    if (gameState.winner) {
      timer = setTimeout(() => {
        fetch('https://188.74.112.126:8002/api/game/reset_game', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        }).then(() => {
          fetchGameState();
          setError('');
          setPlayerName('');
          setPlayerLocked(false);
          localStorage.removeItem('playerName');
          localStorage.removeItem('playerLocked');
        }).catch(() => {
          setError('Error resetting game');
        });
      }, 1000);
    }
    return () => clearTimeout(timer);
  }, [gameState.winner, gameState.current_turn]);

  const makeMove = async (index) => {
    if (!playerLocked) {
      setError('You must lock your name before making moves');
      return;
    }
    if (gameState.names_locked.length < 2) {
      setError('Both players must lock their names before making moves');
      return;
    }
    if (!gameState.current_turn) {
      setError('Game over. No more moves allowed.');
      return;
    }
    if (
      gameState.current_turn.trim().toLowerCase() !== playerName.trim().toLowerCase()
    ) {
      setError('It is not your turn');
      return;
    }
    try {
      const response = await fetch('https://188.74.112.126:8002/api/game/make_move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: playerName, index }),
      });
      if (!response.ok) {
        const text = await response.text();
        setError(text);
      } else {
        setError('');
        await fetchGameState();
      }
    } catch (e) {
      setError('Error making move');
    }
  };

  const getButtonClass = (player) => {
    if (
      player &&
      gameState.players[0] &&
      player.trim().toLowerCase() === gameState.players[0].trim().toLowerCase()
    )
      return 'player1';
    if (
      player &&
      gameState.players[1] &&
      player.trim().toLowerCase() === gameState.players[1].trim().toLowerCase()
    )
      return 'player2';
    return '';
  };

  const getGameStatusMessage = () => {
    if (gameState.winner === "Draw") {
      return "Game ended in a draw";
    }
    if (gameState.winner) {
      return `Winner: ${gameState.winner}`;
    }
    if (gameState.current_turn === null && gameState.names_locked.length > 0) {
      return "Game over. No more moves allowed.";
    }
    return `Current Turn: ${gameState.current_turn || 'Waiting for players'}`;
  };

  return (
    <div className='all-content-div'>
      <Navbar />
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', width: '100vw' }}>
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', justifyContent: 'center', alignItems: "center", border: "4px solid black", borderRadius: "10px" }}>
          <h1>Two Player Noughts and Crosses</h1>
          {!playerLocked ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
              <input
                type="text"
                placeholder={playerName || "Enter your name"}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                disabled={gameState.names_locked ? (gameState.names_locked.length >= 2 ? true : false) : false}
                style={{ marginBottom: '8px' }}
              />
              <button onClick={lockName} disabled={gameState.names_locked ? (gameState.names_locked.length >= 2 ? true : false) : false}>
                Lock Name
              </button>
              {gameState.names_locked && gameState.names_locked.length >= 2 && (
                <p style={{ color: 'red' }}>
                  Two players already locked in. Please refresh or try again later.
                </p>
              )}
            </div>
          ) : (
            <div style={{display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center'}}>
              <p>Your name: {playerName}</p>
              <p>You are Player {playerNumber}</p>
            </div>
          )}
          <div style={{ marginTop: '10px' }}>
            <h2>{getGameStatusMessage()}</h2>
          </div>
          {error && <div style={{ color: 'red' }}>{error}</div>}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 70px)',
              gridGap: '10px',
              marginTop: '20px',
              pointerEvents: gameState.winner || gameState.current_turn === null ? 'none' : 'auto',
              opacity: gameState.winner || gameState.current_turn === null ? 0.5 : 1,
            }}
          >
            {gameState.grid && gameState.grid.flat().map((player, index) => (
              <GridButton
                key={index}
                onClick={() => {
                  if (gameState.winner || gameState.current_turn === null) return;
                  makeMove(index);
                }}
                className={getButtonClass(player)}
                playerName={player}
                gameState={gameState}
              >
                {player === gameState.players[0]
                  ? 'X'
                  : player === gameState.players[1]
                  ? 'O'
                  : ''}
              </GridButton>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
