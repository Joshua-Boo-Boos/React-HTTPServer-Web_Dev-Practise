import { useState } from 'react'
import MD5 from 'crypto-js/md5'
import './Sudoku.css'
import Navbar from '../Navbar/Navbar';

class SudokuSolver {
  constructor(board) {
    this.board = board.map(row => [...row]);
  }

  solve() {
    if (this.backtrack()) {
      return this.board.map(row => [...row]);
    }
    return null;
  }

  backtrack(row = 0, col = 0) {
    const [nextRow, nextCol] = this.findEmpty(row, col);
    if (nextRow === -1) return true; // solved the puzzle
    
    for (let i = 1; i <= 9; i++) {
      const numStr = i.toString();
      if (this.isValid(nextRow, nextCol, numStr)) {
        this.board[nextRow][nextCol] = numStr;
        if (this.backtrack(nextRow, nextCol)) return true;
        this.board[nextRow][nextCol] = '';
      }
    }
    return false;
  }

  isValid(row, col, num) {
    // Check row
    for (let i = 0; i < 9; i++) {
      if (i !== col && this.board[row][i] === num) return false;
    }
    
    // Check column
    for (let i = 0; i < 9; i++) {
      if (i !== row && this.board[i][col] === num) return false;
    }
    
    // Check 3x3 subgrid
    const boxRow = Math.floor(row / 3) * 3;
    const boxCol = Math.floor(col / 3) * 3;
    
    for (let i = boxRow; i < boxRow + 3; i++) {
      for (let j = boxCol; j < boxCol + 3; j++) {
        if ((i !== row || j !== col) && this.board[i][j] === num) return false;
      }
    }
    
    return true;
  }

  findEmpty(row, col) {
    for (let r = row; r < 9; r++) {
      for (let c = (r === row ? col : 0); c < 9; c++) {
        if (this.board[r][c] === '' || this.board[r][c] === null || this.board[r][c] === undefined) {
          return [r, c];
        }
      }
    }
    return [-1, -1];
  }
}

const makeGrid = () => {
  return new Array(9).fill('').map(row => new Array(9).fill(''));
};

function Sudoku() {
  const [board, setBoard] = useState(makeGrid());
  const [solution, setSolution] = useState(null);
  const [solving, setSolving] = useState(false);
  const [displayedSolution, setDisplayedSolution] = useState(false);
  const [solvedGrids, setSolvedGrids] = useState([]);
  const [username, setUsername] = useState('');
  const [inputUsername, setInputUsername] = useState('');
  const [inputPassword, setInputPassword] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);
  const [unchangeableValues, setUnchangeableValues] = useState([]);

  async function getCompletedGrids(usernameString) {
    if (usernameString !== '') {
      const getCompletedGridsURL = 'https://188.74.112.126:8003/api/sudoku/getSolvedPuzzles';
      const response = await fetch(getCompletedGridsURL, {
        method: "post",
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username: usernameString
        })
      });
      const data = await response.json();
      if (data) {
        console.log('data', data);
        setSolvedGrids(data);
      }
    }
  }
  async function submitGridForStorage(usernameString) {
    const submitSolvedPuzzleURL = 'https://188.74.112.126:8003/api/sudoku/submitSolvedPuzzle';
    const response = await fetch(submitSolvedPuzzleURL, {
      method: "post",
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: usernameString,
        grid_json_string: JSON.stringify([...board].flat().join('')),
        used_solver: (solution === null ? false : true)
      })
    })
    const data = await response.json();
  }
  async function login(user, pass) {
    const loginURL = 'https://188.74.112.126:8003/api/sudoku/submitLogin';
    const response = await fetch(loginURL, {
      method: 'post',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        username: MD5(user).toString(),
        password: MD5(pass).toString()
      })
    })
    const data = await response.json();
    console.log('data', data);
    if (data) {
      if (data.loginSuccess && data.loginSuccess === true) {
        console.log('Logged In');
        setLoggedIn(() => true);
        setUsername(MD5(inputUsername).toString());
        setInputUsername('');
        setInputPassword('');
      } else if (data.error) {
        console.error('Error: ', data.error);
        alert('Invalid password submitted!');
      }
    }
  }
  const logout = () => {
    setLoggedIn(!loggedIn);
    setUsername('');
    setSolvedGrids([]);
  }
  const clearCell = (idx_row, idx_col) => {
    let boardCopy = [...board];
    if (unchangeableValues.indexOf([idx_row,idx_col]) !== -1) {
      boardCopy[idx_row][idx_col] = '';
      setBoard(boardCopy);
    }
  }
  const verifySolution = () => {
    if (checkWon()) {
      if (loggedIn) {
        submitGridForStorage(username);
        console.log('Logged In And Submitted Grid For Storage');
      }
      alert('You have won!');
      clearGrid();
    } else {
      alert('You have not yet won!');
    }
  }
  const checkWon = () => {
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        if (board[i][j] === '') {
          return false;
        } else if (!validCellValue(board[i][j], i, j, board)) {
          return false;
        }
      }
    }
    return true;
  }
  const generateGridValues = () => {
    const boardCopy = board.map(row => [...row]);
    if (boardCopy.flat().filter(val => (val === '')).length !== 81) clearGrid();

    let randomValuesCount = 0;
    let chosenValues = Array.from({length: 9}, () => null);
    while (randomValuesCount < 9) {
      let randomValue = (Math.floor(Math.random() * 9) + 1).toString();
      while (chosenValues.indexOf(randomValue) !== -1) {
        randomValue = (Math.floor(Math.random() * 9) + 1).toString();
      }
      chosenValues[randomValuesCount] = randomValue;
      randomValuesCount++;
    }
    let newGrid = Array.from({length: 9}, () => Array(9).fill(''));
    newGrid[0] = chosenValues;
    console.log('New grid with initial row:', newGrid);
    const solver = new SudokuSolver(newGrid);
    const solution = solver.solve();
    console.log('Solution:', solution);
    let solutionCopy = solution.map(row => [...row]);
    let fixedValues = [];
    if (solutionCopy) {
      let removedValues = 0;
      while (removedValues < 45) {
        let randomRow = Math.floor(Math.random() * 9);
        let randomCol = Math.floor(Math.random() * 9);
        while (solutionCopy[randomRow][randomCol] === '') {
          randomRow = Math.floor(Math.random() * 9);
          randomCol = Math.floor(Math.random() * 9);
        }
        solutionCopy[randomRow][randomCol] = '';
        removedValues++;
      }
      for (let i = 0; i < 9; i++) {
        for (let j = 0; j < 9; j++) {
          if (solutionCopy[i][j] !== '') {
            fixedValues.push([i, j]);
          }
        }
      }
      console.log('Solution Copy (modified solution for new grid):', solutionCopy);
      setBoard(solutionCopy);
      setUnchangeableValues(fixedValues);
    }
  }
  const clearGrid = () => {
    const clearedGrid = new Array(9).fill('').map(row => new Array(9).fill(''));
    setBoard(clearedGrid);
    setSolution(null);
    setSolving(false);
    setDisplayedSolution(false);
    setUnchangeableValues([]);
  };
  const solveGrid = () => {
    const solver = new SudokuSolver(board);
    setSolving(() => true);
    const resultingSolution = solver.solve();
    setSolving(() => false);
    setSolution(() => resultingSolution);
  };
  const getHint = () => {
    var currentBoard = [...board];
    var currentChosenGrids = 0;
    while (currentChosenGrids < 1) {
      const randomRow = Math.floor(Math.random() * 9);
      const randomCol = Math.floor(Math.random() * 9);
      if (currentBoard[randomRow][randomCol] === '') {
        currentBoard[randomRow][randomCol] = solution[randomRow][randomCol];
        currentChosenGrids++;
      }
    }
    setBoard(currentBoard);
  };
  const displaySolution = () => {
    if (solution !== null && solving === false) {
      console.log('solution: ', solution, ' board: ', board)
      setBoard(() => solution);
      setDisplayedSolution(true);
    }
  };
  const validCellValue = (val, idx_row, idx_col, givenBoard) => {
    if (isNaN(Number(val)) || val < 1 || val > 9) return false;
    for (let i = 0; i < 9; i++) {
      if (givenBoard[i][idx_col] === val && i !== idx_row) {
        return false;
      };
    };
    for (let j = 0; j < 9; j++) {
      if (givenBoard[idx_row][j] === val && j !== idx_col) {
        return false;
      };
    };
    const row3By3Min = Math.floor(idx_row / 3) * 3;
    const col3By3Min = Math.floor(idx_col / 3) * 3;
    const row3By3Max = row3By3Min + 3;
    const col3By3Max = col3By3Min + 3;
    for (let i = row3By3Min; i < row3By3Max; i++) {
      for (let j = col3By3Min; j < col3By3Max; j++) {
        if (givenBoard[i][j] === val && (i !== idx_row || j !== idx_col)) {
          return false;
        };
      };
    };
    return true;
  };
  const cellValueChanged = (val, idx_row, idx_col) => {
    if (unchangeableValues.indexOf([idx_row,idx_col]) !== -1) {
      return
    } else {
      if (val === '') {
        let boardCopy = [...board];
        boardCopy[idx_row][idx_col] = '';
        setBoard(boardCopy);
      } else if (validCellValue(val, idx_row, idx_col, board)) {
        let boardCopy = [...board];
        boardCopy[idx_row][idx_col] = val;
        setBoard(boardCopy);
      }
    }
  }
  return (
    <>
      <Navbar />
      <div className="sudoku-container">
        <h1 className="sudoku-title">
          React - Sudoku
        </h1>
        <div className="sudoku-grid">
          {board.map((row, rowIndex) => (
            <div id={rowIndex} className="row">
              {row.map((cell, columnIndex) => (
                <div id={`${rowIndex}-${columnIndex}`} className="cell">
                  <input
                    style={{color: (unchangeableValues.some(([r,c]) => (r === rowIndex && c === columnIndex)) ? 'red' : 'black')}}
                    disabled={(unchangeableValues.some(([r,c]) => (r === rowIndex && c === columnIndex)) ? true : false)}
                    id={`${rowIndex}-${columnIndex}-${board[rowIndex][columnIndex]}`} 
                    value={board[rowIndex][columnIndex]} 
                    onChange={(e) => cellValueChanged(e.target.value, rowIndex, columnIndex)} 
                    onClick={() => {clearCell(rowIndex, columnIndex);}}
                    type="text" 
                    className="cell-text"
                    maxLength="1"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="controls">
          <button onClick={() => generateGridValues()} className="generate-grid-values-button">
            Generate Grid
          </button>
          <button disabled={([...board].flat().filter(value => (value === '')).length === 81) ? true : false} onClick={() => clearGrid()} className="clear-grid-button">
            Clear Grid
          </button>
          <button disabled={(unchangeableValues.length === 0 || (solution === null && solving === true)) ? true : false} onClick={() => solveGrid(board)} className="solve-grid-button">
            Solve Grid
          </button>
          <button disabled={(solution === null || (solution !== null && displayedSolution === true)) ? true : false} onClick={() => displaySolution()} className="display-solution-button">
            Display Solution
          </button>
          <button disabled={(solution === null || (solution !== null && displayedSolution === true)) ? true : false} onClick={() => getHint()} className="get-hints-button">
            Get Hints
          </button>
          <button onClick={() => verifySolution()} disabled={([...board].flat().filter(val => (val === '')).length !== 0) ? true : false} className="check-solved-puzzle">
            Check Solution
          </button>
        </div>
        <div className="elements-under-grid">
          <div className="service-controls">
            <input id={'input-username'} disabled={loggedIn ? true : false} placeholder='Enter username here' value={inputUsername} onChange={(e) => setInputUsername(e.target.value)} type="text" className="username-input" />
            <input id={'input-password'} disabled={loggedIn ? true : false} placeholder='Enter password here' value={inputPassword} onChange={(e) => setInputPassword(e.target.value)} type="text" className="password-input" />
            <button disabled={loggedIn ? true : false} onClick={() => login(inputUsername, inputPassword)} className="submit-login">
              Login
            </button>
            <button disabled={loggedIn ? false : true} onClick={() => getCompletedGrids(username)} className="retrieve-solved-puzzles">
              Retrieve Solved Puzzles
            </button>
            <button disabled={loggedIn ? false : true} onClick={() => logout()} className="logout-button">
              Logout
            </button>
          </div>
          <div className="obtained-solved-puzzles">
            {solvedGrids.map((object, index) => (
              <div id={`solved-grid-values-obtained-div-${object}-${index}`} className="solved-grid-values-obtained-div">
                <div id={`solved-grid-values-obtained-row-${object}-${index}`} className='solved-grid-values-obtained-row'>
                  {Array.from(object.grid.slice(1, 10)).map(gridValue => (<span id={`solved-grid-values-obtained-row-${object}-${index}-1`} className="grid-value-span">{gridValue}</span>))}
                </div>
                <div className='solved-grid-values-obtained-row'>
                  {Array.from(object.grid.slice(10, 19)).map(gridValue => (<span id={`solved-grid-values-obtained-row-${object}-${index}-2`} className="grid-value-span">{gridValue}</span>))}
                </div>
                <div className='solved-grid-values-obtained-row'>
                  {Array.from(object.grid.slice(19, 28)).map(gridValue => (<span id={`solved-grid-values-obtained-row-${object}-${index}-3`} className="grid-value-span">{gridValue}</span>))}
                </div>
                <div className='solved-grid-values-obtained-row'>
                  {Array.from(object.grid.slice(28, 37)).map(gridValue => (<span id={`solved-grid-values-obtained-row-${object}-${index}-4`} className="grid-value-span">{gridValue}</span>))}
                </div>
                <div className='solved-grid-values-obtained-row'>
                  {Array.from(object.grid.slice(37, 46)).map(gridValue => (<span id={`solved-grid-values-obtained-row-${object}-${index}-5`} className="grid-value-span">{gridValue}</span>))}
                </div>
                <div className='solved-grid-values-obtained-row'>
                  {Array.from(object.grid.slice(46, 55)).map(gridValue => (<span id={`solved-grid-values-obtained-row-${object}-${index}-6`} className="grid-value-span">{gridValue}</span>))}
                </div>
                <div className='solved-grid-values-obtained-row'>
                  {Array.from(object.grid.slice(55, 64)).map(gridValue => (<span id={`solved-grid-values-obtained-row-${object}-${index}-7`} className="grid-value-span">{gridValue}</span>))}
                </div>
                <div className='solved-grid-values-obtained-row'>
                  {Array.from(object.grid.slice(64, 73)).map(gridValue => (<span id={`solved-grid-values-obtained-row-${object}-${index}-8`} className="grid-value-span">{gridValue}</span>))}
                </div>
                <div className='solved-grid-values-obtained-row'>
                  {Array.from(object.grid.slice(73, 82)).map(gridValue => (<span id={`solved-grid-values-obtained-row-${object}-${index}-9`} className="grid-value-span">{gridValue}</span>))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </> 
  )
}

export default Sudoku
