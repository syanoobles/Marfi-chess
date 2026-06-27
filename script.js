// ==================== KONFIGURASI & VARIABEL GLOBAL ====================
const PIECES = {
  K: '\u2654', Q: '\u2655', R: '\u2656', B: '\u2657', N: '\u2658', P: '\u2659',
  k: '\u265A', q: '\u265B', r: '\u265C', b: '\u265D', n: '\u265E', p: '\u265F'
};

const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

// Piece-Square Tables untuk Evaluasi Posisi yang Akurat
const PST = {
  p: [[0,0,0,0,0,0,0,0],[50,50,50,50,50,50,50,50],[10,10,20,30,30,20,10,10],[5,5,10,25,25,10,5,5],[0,0,0,20,20,0,0,0],[5,-5,-10,0,0,-10,-5,5],[5,10,10,-20,-20,10,10,5],[0,0,0,0,0,0,0,0]],
  n: [[-50,-40,-30,-30,-30,-30,-40,-50],[-40,-20,0,0,0,0,-20,-40],[-30,0,10,15,15,10,0,-30],[-30,5,15,20,20,15,5,-30],[-30,0,15,20,20,15,0,-30],[-30,5,10,15,15,10,5,-30],[-40,-20,0,5,5,0,-20,-40],[-50,-40,-30,-30,-30,-30,-40,-50]],
  b: [[-20,-10,-10,-10,-10,-10,-10,-20],[-10,0,0,0,0,0,0,-10],[-10,0,5,10,10,5,0,-10],[-10,5,5,10,10,5,5,-10],[-10,0,10,10,10,10,0,-10],[-10,10,10,10,10,10,10,-10],[-10,5,0,0,0,0,5,-10],[-20,-10,-10,-10,-10,-10,-10,-20]],
  r: [[0,0,0,0,0,0,0,0],[5,10,10,10,10,10,10,5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[0,0,0,5,5,0,0,0]],
  q: [[-20,-10,-10,-5,-5,-10,-10,-20],[-10,0,0,0,0,0,0,-10],[-10,0,5,5,5,5,0,-10],[-5,0,5,5,5,5,0,-5],[0,0,5,5,5,5,0,-5],[-10,5,5,5,5,5,0,-10],[-10,0,5,0,0,0,0,-10],[-20,-10,-10,-5,-5,-10,-10,-20]],
  k: [[-30,-40,-40,-50,-50,-40,-40,-30],[-30,-40,-40,-50,-50,-40,-40,-30],[-30,-40,-40,-50,-50,-40,-40,-30],[-30,-40,-40,-50,-50,-40,-40,-30],[-20,-30,-30,-40,-40,-30,-30,-20],[-10,-20,-20,-20,-20,-20,-20,-10],[20,20,0,0,0,0,20,20],[20,30,10,0,0,10,30,20]]
};

let board = [];
let selectedSquare = null;
let validMoves = [];
let turn = 'white';
let moveHistory = [];
let moveNotation = [];
let gameOver = false;
let aiEnabled = false;
let lastMove = null;
let castlingRights = { wK: true, wQ: true, bK: true, bQ: true };
let enPassantTarget = null;
let aiThinking = false;
let botDifficulty = 'normal';
let currentGameMode = 'pvp';
let evalHistory = [0]; 

// Variabel Kepribadian Bot (Agresivitas & Risiko)
let botPersonality = { aggression: 0.5, risk: 0.5 };

// Stats Tracking
let playerStats = { totalLoss: 0, bestMoveLoss: 0 }; 

// ==================== FUNGSI INISIALISASI ====================
function initBoard() {
  const initial = [
    ['r','n','b','q','k','b','n','r'],
    ['p','p','p','p','p','p','p','p'],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['P','P','P','P','P','P','P','P'],
    ['R','N','B','Q','K','B','N','R']
  ];
  board = initial.map(row => [...row]);
  
  playerStats = { totalLoss: 0, bestMoveLoss: 0 };
  evalHistory = [0];
  updateAccuracy();
  
  renderBoard();
  drawEvalGraph();
  resetCommentary();
  updateEvalBar();
}

function isWhite(piece) { return piece && piece === piece.toUpperCase(); }
function isBlack(piece) { return piece && piece === piece.toLowerCase(); }
function pieceColor(piece) {
  if (!piece) return null;
  return isWhite(piece) ? 'white' : 'black';
}

// ==================== RENDERING BOARD ====================
function renderBoard() {
  const boardEl = document.getElementById('chessBoard');
  if (!boardEl) return;
  boardEl.innerHTML = '';

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const square = document.createElement('div');
      const isLight = (row + col) % 2 === 0;
      square.className = `square ${isLight ? 'light' : 'dark'}`;
      square.dataset.row = row;
      square.dataset.col = col;

      if (lastMove) {
        if ((row === lastMove.fromRow && col === lastMove.fromCol) ||
            (row === lastMove.toRow && col === lastMove.toCol)) {
          square.classList.add('last-move');
        }
      }

      if (selectedSquare && selectedSquare.row === row && selectedSquare.col === col) {
        square.classList.add('selected');
      }

      const isValid = validMoves.some(m => m.row === row && m.col === col);
      if (isValid) {
        if (board[row][col]) square.classList.add('valid-capture');
        else square.classList.add('valid-move');
      }

      const piece = board[row][col];
      if (piece && piece.toLowerCase() === 'k' && isInCheck(pieceColor(piece))) {
        square.classList.add('check');
      }

      if (piece) {
        const pieceEl = document.createElement('span');
        pieceEl.className = `piece ${isWhite(piece) ? 'white-piece' : 'black-piece'}`;
        pieceEl.textContent = PIECES[piece];
        square.appendChild(pieceEl);
      }

      if (col === 0) {
        const label = document.createElement('span');
        label.className = 'rank-label';
        label.textContent = 8 - row;
        square.appendChild(label);
      }
      if (row === 7) {
        const label = document.createElement('span');
        label.className = 'file-label';
        label.textContent = String.fromCharCode(97 + col);
        square.appendChild(label);
      }

      square.addEventListener('click', () => handleSquareClick(row, col));
      boardEl.appendChild(square);
    }
  }
}

function handleSquareClick(row, col) {
  if (gameOver || aiThinking) return;
  if (aiEnabled && turn === 'black') return;

  const piece = board[row][col];

  if (selectedSquare && validMoves.some(m => m.row === row && m.col === col)) {
    const movingPiece = board[selectedSquare.row][selectedSquare.col];
    if (movingPiece.toLowerCase() === 'p' && (row === 0 || row === 7)) {
      showPromotionModal(selectedSquare.row, selectedSquare.col, row, col, pieceColor(movingPiece));
      return;
    }
    makeMove(selectedSquare.row, selectedSquare.col, row, col);
    selectedSquare = null;
    validMoves = [];
    renderBoard();
    return;
  }

  if (piece && pieceColor(piece) === turn) {
    selectedSquare = { row, col };
    validMoves = getValidMoves(row, col);
    renderBoard();
  } else {
    selectedSquare = null;
    validMoves = [];
    renderBoard();
  }
}

// ==================== LOGIKA GERAKAN (RULES) ====================
function getValidMoves(row, col) {
  const piece = board[row][col];
  if (!piece) return [];
  const color = pieceColor(piece);
  const moves = getRawMoves(row, col, piece);
  return moves.filter(m => {
    const testBoard = board.map(r => [...r]);
    testBoard[m.row][m.col] = testBoard[row][col];
    testBoard[row][col] = '';
    if (piece.toLowerCase() === 'p' && enPassantTarget &&
        m.row === enPassantTarget.row && m.col === enPassantTarget.col) {
      const epRow = color === 'white' ? m.row + 1 : m.row - 1;
      testBoard[epRow][m.col] = '';
    }
    return !isKingInCheck(color, testBoard);
  });
}

function getRawMoves(row, col, piece) {
  const color = pieceColor(piece);
  const type = piece.toLowerCase();
  const moves = [];
  const directions = {
    r: [[0,1],[0,-1],[1,0],[-1,0]],
    b: [[1,1],[1,-1],[-1,1],[-1,-1]],
    q: [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]],
    n: [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]],
    k: [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]]
  };

  if (type === 'p') {
    const dir = color === 'white' ? -1 : 1;
    const startRow = color === 'white' ? 6 : 1;
    if (inBounds(row+dir, col) && !board[row+dir][col]) {
      moves.push({row: row+dir, col});
      if (row === startRow && !board[row+2*dir][col]) {
        moves.push({row: row+2*dir, col});
      }
    }
    for (const dc of [-1, 1]) {
      const nr = row+dir, nc = col+dc;
      if (inBounds(nr, nc)) {
        if (board[nr][nc] && pieceColor(board[nr][nc]) !== color) {
          moves.push({row: nr, col: nc});
        }
        if (enPassantTarget && enPassantTarget.row === nr && enPassantTarget.col === nc) {
          moves.push({row: nr, col: nc});
        }
      }
    }
  } else if (type === 'n' || type === 'k') {
    for (const [dr, dc] of directions[type]) {
      const nr = row+dr, nc = col+dc;
      if (inBounds(nr, nc) && pieceColor(board[nr][nc]) !== color) {
        moves.push({row: nr, col: nc});
      }
    }
    if (type === 'k') {
      const r = color === 'white' ? 7 : 0;
      if (row === r && col === 4) {
        const kSide = color === 'white' ? castlingRights.wK : castlingRights.bK;
        const qSide = color === 'white' ? castlingRights.wQ : castlingRights.bQ;
        if (kSide && !board[r][5] && !board[r][6] && board[r][7] &&
            board[r][7].toLowerCase() === 'r' && pieceColor(board[r][7]) === color) {
          if (!isInCheck(color) && !isSquareAttacked(r, 5, color) && !isSquareAttacked(r, 6, color)) {
            moves.push({row: r, col: 6});
          }
        }
        if (qSide && !board[r][3] && !board[r][2] && !board[r][1] &&
            board[r][0] && board[r][0].toLowerCase() === 'r' && pieceColor(board[r][0]) === color) {
          if (!isInCheck(color) && !isSquareAttacked(r, 3, color) && !isSquareAttacked(r, 2, color)) {
            moves.push({row: r, col: 2});
          }
        }
      }
    }
  } else {
    for (const [dr, dc] of directions[type]) {
      let nr = row+dr, nc = col+dc;
      while (inBounds(nr, nc)) {
        if (board[nr][nc]) {
          if (pieceColor(board[nr][nc]) !== color) moves.push({row: nr, col: nc});
          break;
        }
        moves.push({row: nr, col: nc});
        nr += dr; nc += dc;
      }
    }
  }
  return moves;
}

function inBounds(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

function isSquareAttacked(row, col, byColor, testBoard) {
  const b = testBoard || board;
  const enemyColor = byColor === 'white' ? 'black' : 'white';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (b[r][c] && pieceColor(b[r][c]) === enemyColor) {
        const mv = getRawMovesFromBoard(r, c, b[r][c], b);
        if (mv.some(m => m.row === row && m.col === col)) return true;
      }
    }
  }
  return false;
}

function isInCheck(color) { return isKingInCheck(color, board); }

function isKingInCheck(color, testBoard) {
  let kr, kc;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (testBoard[r][c] && testBoard[r][c].toLowerCase() === 'k' && pieceColor(testBoard[r][c]) === color) {
        kr = r; kc = c;
      }
    }
  }
  if (kr === undefined) return false;
  return isSquareAttacked(kr, kc, color, testBoard);
}

function getRawMovesFromBoard(row, col, piece, testBoard) {
  const color = pieceColor(piece);
  const type = piece.toLowerCase();
  const moves = [];
  const directions = {
    r: [[0,1],[0,-1],[1,0],[-1,0]],
    b: [[1,1],[1,-1],[-1,1],[-1,-1]],
    q: [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]],
    n: [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]],
    k: [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]]
  };

  if (type === 'p') {
    const dir = color === 'white' ? -1 : 1;
    for (const dc of [-1, 1]) {
      const nr = row+dir, nc = col+dc;
      if (inBounds(nr, nc)) moves.push({row: nr, col: nc});
    }
  } else if (type === 'n' || type === 'k') {
    for (const [dr, dc] of directions[type]) {
      const nr = row+dr, nc = col+dc;
      if (inBounds(nr, nc)) moves.push({row: nr, col: nc});
    }
  } else {
    for (const [dr, dc] of directions[type]) {
      let nr = row+dr, nc = col+dc;
      while (inBounds(nr, nc)) {
        moves.push({row: nr, col: nc});
        if (testBoard[nr][nc]) break;
        nr += dr; nc += dc;
      }
    }
  }
  return moves;
}

function hasLegalMoves(color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] && pieceColor(board[r][c]) === color) {
        if (getValidMoves(r, c).length > 0) return true;
      }
    }
  }
  return false;
}

// ==================== EKSEKUSI GERAKAN ====================
function makeMove(fromRow, fromCol, toRow, toCol, promotionPiece) {
  const piece = board[fromRow][fromCol];
  const captured = board[toRow][toCol];
  const color = pieceColor(piece);
  const type = piece.toLowerCase();

  const state = {
    board: board.map(r => [...r]),
    turn,
    castlingRights: {...castlingRights},
    enPassantTarget: enPassantTarget ? {...enPassantTarget} : null,
    lastMove: lastMove ? {...lastMove} : null,
    moveNotation: JSON.parse(JSON.stringify(moveNotation)),
    playerStats: {...playerStats},
    evalHistory: [...evalHistory]
  };
  moveHistory.push(state);

  let epCapture = false;
  if (type === 'p' && enPassantTarget &&
      toRow === enPassantTarget.row && toCol === enPassantTarget.col) {
    const epRow = color === 'white' ? toRow + 1 : toRow - 1;
    board[epRow][toCol] = '';
    epCapture = true;
  }

  if (type === 'k' && Math.abs(toCol - fromCol) === 2) {
    if (toCol === 6) {
      board[fromRow][5] = board[fromRow][7];
      board[fromRow][7] = '';
    } else if (toCol === 2) {
      board[fromRow][3] = board[fromRow][0];
      board[fromRow][0] = '';
    }
  }

  board[toRow][toCol] = piece;
  board[fromRow][fromCol] = '';

  if (type === 'p' && (toRow === 0 || toRow === 7)) {
    const promo = promotionPiece || 'q';
    board[toRow][toCol] = color === 'white' ? promo.toUpperCase() : promo.toLowerCase();
  }

  if (type === 'k') {
    if (color === 'white') { castlingRights.wK = false; castlingRights.wQ = false; }
    else { castlingRights.bK = false; castlingRights.bQ = false; }
  }
  if (type === 'r') {
    if (fromRow === 7 && fromCol === 7) castlingRights.wK = false;
    if (fromRow === 7 && fromCol === 0) castlingRights.wQ = false;
    if (fromRow === 0 && fromCol === 7) castlingRights.bK = false;
    if (fromRow === 0 && fromCol === 0) castlingRights.bQ = false;
  }

  if (type === 'p' && Math.abs(toRow - fromRow) === 2) {
    enPassantTarget = { row: (fromRow + toRow) / 2, col: fromCol };
  } else {
    enPassantTarget = null;
  }

  lastMove = { fromRow, fromCol, toRow, toCol };

  const notation = getNotation(piece, fromRow, fromCol, toRow, toCol, captured, type, promotionPiece);
  const moveNum = Math.floor(moveNotation.length / 2) + 1;

  const nextColor = color === 'white' ? 'black' : 'white';
  const nextInCheck = isInCheck(nextColor);
  const nextHasMoves = hasLegalMoves(nextColor);

  let finalNotation = notation;
  if (nextInCheck && !nextHasMoves) finalNotation += '#';
  else if (nextInCheck) finalNotation += '+';

  if (turn === 'white') {
    moveNotation.push({ num: moveNum, white: finalNotation, black: '' });
  } else {
    if (moveNotation.length > 0) moveNotation[moveNotation.length - 1].black = finalNotation;
  }

  turn = nextColor;
  updateMoveList();
  updateTurnIndicator();
  updateEvalBar();

  analyzeLastMove(color, fromRow, fromCol, toRow, toCol, captured);

  if (!nextHasMoves) {
    gameOver = true;
    if (nextInCheck) showToast(`Checkmate! ${color === 'white' ? 'White' : 'Black'} wins!`);
    else showToast('Stalemate! Draw.');
    document.getElementById('aiThinking').classList.remove('show');
    aiThinking = false;
    return;
  }

  if (aiEnabled && turn === 'black' && !gameOver && !aiThinking) {
    aiThinking = true;
    document.getElementById('aiThinking').classList.add('show');
    setTimeout(() => {
      makeAIMove();
      aiThinking = false;
      document.getElementById('aiThinking').classList.remove('show');
    }, 600);
  }
}

function getNotation(piece, fromRow, fromCol, toRow, toCol, captured, type, promo) {
  if (type === 'k' && Math.abs(toCol - fromCol) === 2) {
    return toCol === 6 ? 'O-O' : 'O-O-O';
  }
  const files = 'abcdefgh';
  const ranks = '87654321';
  let notation = '';
  if (type !== 'p') notation += piece.toUpperCase();
  else if (captured || fromCol !== toCol) notation += files[fromCol];
  if (captured || (type === 'p' && fromCol !== toCol)) notation += 'x';
  notation += files[toCol] + ranks[toRow];
  if (promo) notation += '=' + promo.toUpperCase();
  return notation;
}

// ==================== AI ENGINE DENGAN KEPRIBADIAN ====================
function evaluateBoard() {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const type = p.toLowerCase();
      const val = PIECE_VALUES[type] || 0;
      const pst = PST[type];
      const pstVal = pst ? (isWhite(p) ? pst[r][c] : pst[7-r][c]) : 0;
      if (isWhite(p)) score += val + pstVal;
      else score -= val + pstVal;
    }
  }
  return score;
}

function minimax(depth, alpha, beta, isMaximizing) {
  if (depth === 0) return evaluateBoard();

  const color = isMaximizing ? 'white' : 'black';
  let allMoves = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] && pieceColor(board[r][c]) === color) {
        const moves = getValidMoves(r, c);
        for (const m of moves) {
          allMoves.push({ fromRow: r, fromCol: c, toRow: m.row, toCol: m.col });
        }
      }
    }
  }

  if (allMoves.length === 0) {
    if (isInCheck(color)) return isMaximizing ? -99999 : 99999;
    return 0;
  }

  allMoves.sort((a, b) => {
    const capA = board[a.toRow][a.toCol] ? PIECE_VALUES[board[a.toRow][a.toCol].toLowerCase()] : 0;
    const capB = board[b.toRow][b.toCol] ? PIECE_VALUES[board[b.toRow][b.toCol].toLowerCase()] : 0;
    return capB - capA;
  });

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const m of allMoves) {
      const saved = applyMoveTemp(m);
      const eval_ = minimax(depth - 1, alpha, beta, false);
      undoMoveTemp(m, saved);
      maxEval = Math.max(maxEval, eval_);
      alpha = Math.max(alpha, eval_);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const m of allMoves) {
      const saved = applyMoveTemp(m);
      const eval_ = minimax(depth - 1, alpha, beta, true);
      undoMoveTemp(m, saved);
      minEval = Math.min(minEval, eval_);
      beta = Math.min(beta, eval_);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

function applyMoveTemp(m) {
  const saved = {
    piece: board[m.fromRow][m.fromCol],
    captured: board[m.toRow][m.toCol],
    epCapture: null, epRow: -1, epCol: -1,
    rookFrom: null, rookTo: null
  };

  const piece = saved.piece;
  const type = piece.toLowerCase();
  const color = pieceColor(piece);

  if (type === 'p' && enPassantTarget &&
      m.toRow === enPassantTarget.row && m.toCol === enPassantTarget.col) {
    const epRow = color === 'white' ? m.toRow + 1 : m.toRow - 1;
    saved.epCapture = board[epRow][m.toCol];
    saved.epRow = epRow;
    saved.epCol = m.toCol;
    board[epRow][m.toCol] = '';
  }

  if (type === 'k' && Math.abs(m.toCol - m.fromCol) === 2) {
    if (m.toCol === 6) {
      saved.rookFrom = {r: m.fromRow, c: 7};
      saved.rookTo = {r: m.fromRow, c: 5};
      board[m.fromRow][5] = board[m.fromRow][7];
      board[m.fromRow][7] = '';
    } else {
      saved.rookFrom = {r: m.fromRow, c: 0};
      saved.rookTo = {r: m.fromRow, c: 3};
      board[m.fromRow][3] = board[m.fromRow][0];
      board[m.fromRow][0] = '';
    }
  }

  board[m.toRow][m.toCol] = piece;
  board[m.fromRow][m.fromCol] = '';

  if (type === 'p' && (m.toRow === 0 || m.toRow === 7)) {
    board[m.toRow][m.toCol] = color === 'white' ? 'Q' : 'q';
  }

  return saved;
}

function undoMoveTemp(m, saved) {
  const piece = saved.piece;
  const type = piece.toLowerCase();
  const color = pieceColor(piece);

  board[m.fromRow][m.fromCol] = piece;
  board[m.toRow][m.toCol] = saved.captured;

  if (saved.epCapture !== null) {
    board[saved.epRow][saved.epCol] = saved.epCapture;
  }

  if (type === 'k' && Math.abs(m.toCol - m.fromCol) === 2) {
    if (m.toCol === 6) {
      board[m.fromRow][7] = board[m.fromRow][5];
      board[m.fromRow][5] = '';
    } else {
      board[m.fromRow][0] = board[m.fromRow][3];
      board[m.fromRow][3] = '';
    }
  }
}

// Fungsi untuk mengacak kepribadian bot setiap match baru
function randomizeBotPersonality() {
  botPersonality.aggression = Math.random(); // 0.0 (passive) to 1.0 (aggressive)
  botPersonality.risk = Math.random();       // 0.0 (cautious) to 1.0 (risky)
  console.log(`New Bot Personality - Aggression: ${botPersonality.aggression.toFixed(2)}, Risk: ${botPersonality.risk.toFixed(2)}`);
}

function makeAIMove() {
  if (gameOver) return;

  let bestMove = null;
  let bestScore = Infinity;

  const allMoves = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] && pieceColor(board[r][c]) === 'black') {
        const moves = getValidMoves(r, c);
        for (const m of moves) {
          allMoves.push({ fromRow: r, fromCol: c, toRow: m.row, toCol: m.col });
        }
      }
    }
  }

  if (allMoves.length === 0) return;

  allMoves.sort((a, b) => {
    const capA = board[a.toRow][a.toCol] ? PIECE_VALUES[board[a.toRow][a.toCol].toLowerCase()] : 0;
    const capB = board[b.toRow][b.toCol] ? PIECE_VALUES[board[b.toRow][b.toCol].toLowerCase()] : 0;
    return capB - capA;
  });

  // --- DIFFICULTY & PERSONALITY LOGIC ---
  let depth = 2;
  let randomness = 0;

  if (botDifficulty === 'easy') {
    depth = 1; 
    randomness = 0.4; 
  } else if (botDifficulty === 'normal') {
    depth = 2; 
    randomness = 0.15;
  } else if (botDifficulty === 'hard') {
    depth = 3; 
    randomness = 0.05;
  }

  // Adjust randomness based on personality
  randomness += botPersonality.risk * 0.2; 

  if (Math.random() < randomness) {
    const topMovesCount = Math.max(2, Math.floor(allMoves.length * (1 - botPersonality.aggression * 0.5)));
    const limit = Math.min(topMovesCount, allMoves.length);
    const randomIndex = Math.floor(Math.random() * limit);
    bestMove = allMoves[randomIndex];
  } else {
    for (const m of allMoves) {
      const saved = applyMoveTemp(m);
      
      let score = minimax(depth - 1, -Infinity, Infinity, true);
      
      // Apply personality bias
      if (botPersonality.aggression > 0.6) {
        const capturedValue = board[m.toRow][m.toCol] ? PIECE_VALUES[board[m.toRow][m.toCol].toLowerCase()] : 0;
        score -= capturedValue * (botPersonality.aggression - 0.5) * 0.5; 
      }
      
      undoMoveTemp(m, saved);

      if (score < bestScore) {
        bestScore = score;
        bestMove = m;
      }
    }
  }

  if (bestMove) {
    makeMove(bestMove.fromRow, bestMove.fromCol, bestMove.toRow, bestMove.toCol);
    renderBoard();
  }
}

// ==================== ANALISIS & KOMENTAR ====================
function analyzeLastMove(color, fromRow, fromCol, toRow, toCol, captured) {
  if (color !== 'white') return;

  const newScore = evaluateBoard();
  const prevScore = evalHistory[evalHistory.length - 1];
  
  const loss = Math.max(0, prevScore - newScore);
  
  playerStats.totalLoss += loss;
  playerStats.bestMoveLoss += 1;
  
  updateAccuracy();
  generateCommentary(loss, captured, fromRow, fromCol, toRow, toCol);
}

function updateAccuracy() {
  const accEl = document.getElementById('accuracyDisplay');
  if (!accEl) return;
  if (playerStats.bestMoveLoss === 0) {
    accEl.textContent = 'Accuracy: 100%';
    return;
  }
  const avgLoss = playerStats.totalLoss / playerStats.bestMoveLoss;
  let accuracy = Math.max(0, Math.min(100, 100 - (avgLoss / 1.5)));
  accEl.textContent = `Accuracy: ${accuracy.toFixed(1)}%`;
}

function generateCommentary(loss, captured, fromRow, fromCol, toRow, toCol) {
  const container = document.getElementById('commentaryContent');
  if (!container) return;
  let tagClass = '';
  let tagName = '';
  let comment = '';
  
  if (loss < 20) {
    tagClass = 'tag-book'; tagName = 'BOOK MOVE';
    comment = 'Excellent! You are following opening principles perfectly.';
  } else if (loss < 80) {
    tagClass = 'tag-good'; tagName = 'GOOD';
    comment = 'Solid move. Maintains tension without overextending.';
  } else if (loss < 200) {
    tagClass = 'tag-inaccuracy'; tagName = 'INACCURACY';
    comment = 'A bit passive. Consider controlling the center more actively.';
    if (captured) comment = 'Premature capture. Improving piece placement might be better.';
  } else if (loss < 400) {
    tagClass = 'tag-blunder'; tagName = 'MISTAKE';
    comment = 'This weakens your structure. Try to keep pawns connected.';
  } else {
    tagClass = 'tag-blunder'; tagName = 'BLUNDER';
    comment = 'Significant error! You are losing material or allowing a strong attack.';
  }
  
  if (captured && PIECE_VALUES[captured.toLowerCase()] >= 500) {
    tagClass = 'tag-brilliant'; tagName = 'BRILLIANT';
    comment = 'Excellent exchange! Winning major material.';
  }
  
  container.innerHTML = `
    <div class="commentary-tag ${tagClass}">${tagName}</div>
    <div class="commentary-text">${comment}</div>
  `;
}

function resetCommentary() {
  const container = document.getElementById('commentaryContent');
  if (container) container.innerHTML = `<div style="color: #3a5a6a; font-style: italic; font-size: 11px;">Waiting for first move...</div>`;
}

// ==================== UPDATE UI ====================
function showPromotionModal(fromRow, fromCol, toRow, toCol, color) {
  const modal = document.getElementById('promoModal');
  const choices = document.getElementById('promoChoices');
  if (!modal || !choices) return;
  choices.innerHTML = '';
  const pieces = color === 'white' ? ['Q','R','B','N'] : ['q','r','b','n'];
  pieces.forEach(p => {
    const el = document.createElement('div');
    el.className = 'promo-piece';
    el.textContent = PIECES[p];
    el.style.color = color === 'white' ? '#fff' : '#1a1a1a';
    el.onclick = () => {
      modal.classList.remove('show');
      makeMove(fromRow, fromCol, toRow, toCol, p.toLowerCase());
      selectedSquare = null;
      validMoves = [];
      renderBoard();
    };
    choices.appendChild(el);
  });
  modal.classList.add('show');
}

function updateMoveList() {
  const list = document.getElementById('moveList');
  if (!list) return;
  if (moveNotation.length === 0) {
    list.className = 'move-list';
    list.innerHTML = '<span>AWAITING MOVES...</span>';
    return;
  }
  list.className = 'move-list-content';
  list.innerHTML = moveNotation.map(m => `
    <div class="move-entry">
      <span class="move-number">${m.num}.</span>
      <span class="move-white">${m.white}</span>
      <span class="move-black">${m.black || ''}</span>
    </div>
  `).join('');
  list.scrollTop = list.scrollHeight;
}

function updateTurnIndicator() {
  const dot = document.getElementById('turnDot');
  const text = document.getElementById('turnText');
  if (!dot || !text) return;
  if (turn === 'white') {
    dot.className = 'turn-dot';
    text.textContent = 'WHITE TO MOVE';
  } else {
    dot.className = 'turn-dot black-turn';
    text.textContent = 'BLACK TO MOVE';
  }
}

function updateEvalBar() {
  const whiteBar = document.getElementById('evalBarWhite');
  const evalVal = document.getElementById('evalValue');
  if (!whiteBar || !evalVal) return;

  const score = evaluateBoard();
  const diff = score / 100;
  
  evalHistory.push(diff);
  
  const pct = Math.max(5, Math.min(95, 50 + diff * 5));
  whiteBar.style.height = pct + '%';
  evalVal.textContent = diff.toFixed(1);
  
  drawEvalGraph();
}

function drawEvalGraph() {
  const canvas = document.getElementById('evalCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0d1520';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#1a2a3a';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(0, h/2);
  ctx.lineTo(w, h/2);
  ctx.stroke();
  ctx.setLineDash([]);

  if (evalHistory.length > 0) {
    ctx.strokeStyle = '#00d4ff';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#00d4ff';
    ctx.shadowBlur = 10;
    ctx.beginPath();

    const stepX = w / (Math.max(1, evalHistory.length - 1) || 1);
    const clamp = (val) => Math.max(-3, Math.min(3, val));

    for (let i = 0; i < evalHistory.length; i++) {
      const x = i * stepX;
      const y = h/2 - (clamp(evalHistory[i]) / 3) * (h/2 - 10);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    const lastIdx = evalHistory.length - 1;
    const lastX = lastIdx * stepX;
    const lastY = h/2 - (clamp(evalHistory[lastIdx]) / 3) * (h/2 - 10);
    ctx.fillStyle = '#00d4ff';
    ctx.beginPath();
    ctx.arc(lastX, lastY, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function undoMove() {
  if (aiThinking) return;
  if (moveHistory.length === 0) { showToast('No moves to undo'); return; }

  const undoCount = (aiEnabled && turn === 'white' && moveHistory.length >= 2) ? 2 : 1;

  for (let i = 0; i < undoCount && moveHistory.length > 0; i++) {
    const state = moveHistory.pop();
    board = state.board;
    turn = state.turn;
    castlingRights = state.castlingRights;
    enPassantTarget = state.enPassantTarget;
    lastMove = state.lastMove;
    moveNotation = state.moveNotation;
    playerStats = state.playerStats;
    evalHistory = state.evalHistory;
  }

  gameOver = false;
  selectedSquare = null;
  validMoves = [];

  updateMoveList();
  updateTurnIndicator();
  updateEvalBar();
  updateAccuracy();
  renderBoard();
  showToast('Move undone');
}

function showHint() {
  if (gameOver || aiThinking) return;
  let bestMove = null;
  let bestScore = -Infinity;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] && pieceColor(board[r][c]) === turn) {
        const moves = getValidMoves(r, c);
        for (const m of moves) {
          let score = 0;
          if (board[m.row][m.col]) score += PIECE_VALUES[board[m.row][m.col].toLowerCase()] * 5;
          const centerDist = Math.abs(m.row - 3.5) + Math.abs(m.col - 3.5);
          score += (4 - centerDist) * 3;
          score += Math.random() * 5;
          if (score > bestScore) {
            bestScore = score;
            bestMove = { row: r, col: c, toRow: m.row, toCol: m.col };
          }
        }
      }
    }
  }

  if (bestMove) {
    selectedSquare = { row: bestMove.row, col: bestMove.col };
    validMoves = [{ row: bestMove.toRow, col: bestMove.toCol }];
    renderBoard();
    showToast(`Hint: ${String.fromCharCode(97+bestMove.col)}${8-bestMove.row} → ${String.fromCharCode(97+bestMove.toCol)}${8-bestMove.toRow}`);
  }
}

function offerDraw() { 
  const modal = document.getElementById('drawModal');
  if(modal) modal.classList.add('show'); 
}
function confirmDraw() { 
  closeModal('drawModal'); 
  showToast('Draw offer sent!'); 
}
function resignGame() { 
  const modal = document.getElementById('resignModal');
  if(modal) modal.classList.add('show'); 
}
function confirmResign() {
  closeModal('resignModal');
  gameOver = true;
  showToast(`You resigned. ${turn === 'white' ? 'Black' : 'White'} wins!`);
  document.getElementById('aiThinking').classList.remove('show');
  aiThinking = false;
}
function closeModal(id) { 
  const modal = document.getElementById(id);
  if(modal) modal.classList.remove('show'); 
}

function toggleAI() {
  aiEnabled = !aiEnabled;
  const btn = document.getElementById('aiToggle');
  const label = document.getElementById('aiLabel');
  if(btn && label) {
    label.textContent = aiEnabled ? 'AI ON' : 'AI OFF';
    btn.classList.toggle('active', aiEnabled);
  }
  showToast(aiEnabled ? `AI enabled (${botDifficulty.toUpperCase()}) - Black plays automatically` : 'AI disabled');

  if (aiEnabled && turn === 'black' && !gameOver && !aiThinking) {
    aiThinking = true;
    const thinkingEl = document.getElementById('aiThinking');
    if(thinkingEl) thinkingEl.classList.add('show');
    setTimeout(() => {
      makeAIMove();
      aiThinking = false;
      if(thinkingEl) thinkingEl.classList.remove('show');
    }, 600);
  }
}

function updateDifficulty() {
  const select = document.getElementById('difficultySelect');
  if(select) {
    botDifficulty = select.value;
    if (aiEnabled) {
      showToast(`Bot difficulty set to ${botDifficulty.toUpperCase()}`);
    }
  }
}

// ==================== MANAJEMEN GAME & MENU ====================
function startGame(mode) {
  currentGameMode = mode;
  const menu = document.getElementById('mainMenu');
  if(menu) menu.classList.add('hidden');
  
  resetGame();
  
  // Randomize bot personality for variety setiap match baru
  randomizeBotPersonality(); 
  
  const aiControls = document.getElementById('aiControlsContainer');
  
  if (mode === 'ai') {
    aiEnabled = true;
    if(aiControls) aiControls.classList.remove('hidden');
    const aiToggle = document.getElementById('aiToggle');
    const aiLabel = document.getElementById('aiLabel');
    if(aiToggle) aiToggle.classList.add('active');
    if(aiLabel) aiLabel.textContent = 'AI ON';
    showToast('Starting match vs AI (' + botDifficulty.toUpperCase() + ')');
  } else {
    aiEnabled = false;
    if(aiControls) aiControls.classList.add('hidden');
    const aiToggle = document.getElementById('aiToggle');
    const aiLabel = document.getElementById('aiLabel');
    if(aiToggle) aiToggle.classList.remove('active');
    if(aiLabel) aiLabel.textContent = 'AI OFF';
    showToast('Starting Local 1v1 Match');
  }
}

function showMainMenu() {
  const menu = document.getElementById('mainMenu');
  if(menu) menu.classList.remove('hidden');
}

function resetGame() {
  board = [];
  selectedSquare = null;
  validMoves = [];
  turn = 'white';
  moveHistory = [];
  moveNotation = [];
  gameOver = false;
  lastMove = null;
  castlingRights = { wK: true, wQ: true, bK: true, bQ: true };
  enPassantTarget = null;
  aiThinking = false;
  const thinkingEl = document.getElementById('aiThinking');
  if(thinkingEl) thinkingEl.classList.remove('show');
  initBoard();
  updateMoveList();
  updateTurnIndicator();
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  if(!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

// Jalankan inisialisasi saat script dimuat
initBoard();