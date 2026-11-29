// Test script to measure puzzle generation performance and actual removals
const fs = require('fs');
const path = require('path');

// Read the index.html and extract the game logic
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');

// Extract the script content
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
if (!scriptMatch) {
  console.error('Could not find script tag');
  process.exit(1);
}

const script = scriptMatch[1];

// Create a test environment
const fruits = ["🍎","🍌","🍇","🍊","🍓","🍒","🍉","🍐","🍍"];
const levels = [
  {name:"Easy",removals:30},
  {name:"Medium",removals:45},
  {name:"Hard",removals:55},
];

function idx(r,c){return r*9+c;}

function isValid(b){
  for(let r=0;r<9;r++){
    const s=new Set();
    for(let c=0;c<9;c++){
      const v=b[idx(r,c)];
      if(v){if(s.has(v))return false;s.add(v);}
    }
  }
  for(let c=0;c<9;c++){
    const s=new Set();
    for(let r=0;r<9;r++){
      const v=b[idx(r,c)];
      if(v){if(s.has(v))return false;s.add(v);}
    }
  }
  for(let br=0;br<3;br++)for(let bc=0;bc<3;bc++){
    const s=new Set();
    for(let dr=0;dr<3;dr++)for(let dc=0;dc<3;dc++){
      const v=b[idx(br*3+dr,bc*3+dc)];
      if(v){if(s.has(v))return false;s.add(v);}
    }
  }
  return true;
}

function countSolutions(board, limit = 2) {
  let count = 0;
  const b = [...board];
  function solve() {
    if (count >= limit) return;
    const empty = b.indexOf(0);
    if (empty === -1) { count++; return; }
    for (let n = 1; n <= 9; n++) {
      b[empty] = n;
      if (isValid(b)) solve();
      b[empty] = 0;
      if (count >= limit) return;
    }
  }
  solve();
  return count;
}

function genPuzzle(removals) {
  const full = Array(81).fill(0);
  const base = [1,2,3,4,5,6,7,8,9];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      full[r*9+c] = base[(r*3 + Math.floor(r/3) + c) % 9];
    }
  }
  const digitMap = [...base].sort(() => Math.random() - 0.5);
  for (let i = 0; i < 81; i++) full[i] = digitMap[full[i]-1];
  const rowBands = [0,1,2].sort(() => Math.random() - 0.5);
  const colStacks = [0,1,2].sort(() => Math.random() - 0.5);
  const rowsWithin = [0,1,2].sort(() => Math.random() - 0.5);
  const colsWithin = [0,1,2].sort(() => Math.random() - 0.5);
  const shuffled = Array(81).fill(0);
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const rb = rowBands[Math.floor(r/3)];
      const cs = colStacks[Math.floor(c/3)];
      const rw = rowsWithin[r%3];
      const cw = colsWithin[c%3];
      const srcR = rb*3 + rw;
      const srcC = cs*3 + cw;
      shuffled[r*9+c] = full[srcR*9+srcC];
    }
  }
  const puzzle = [...shuffled];
  const fixedArr = Array(81).fill(true);
  const order = [...Array(81).keys()].sort(() => Math.random() - 0.5);
  let removed = 0;
  for (const i of order) {
    if (removed >= removals) break;
    const backup = puzzle[i];
    puzzle[i] = 0;
    if (countSolutions(puzzle) === 1) {
      fixedArr[i] = false;
      removed++;
    } else {
      puzzle[i] = backup;
    }
  }
  return { puzzle, fixedArr, removed };
}

// Test function
async function runTests() {
  const samples = 5;
  
  for (const level of levels) {
    console.log(`\n=== ${level.name} (requested removals: ${level.removals}) ===`);
    const times = [];
    const removals = [];
    
    for (let i = 0; i < samples; i++) {
      const start = Date.now();
      const result = genPuzzle(level.removals);
      const elapsed = Date.now() - start;
      
      times.push(elapsed);
      removals.push(result.removed);
      
      // Verify the puzzle is valid and has unique solution
      const solCount = countSolutions(result.puzzle);
      const valid = isValid(result.puzzle);
      const clues = 81 - result.removed;
      
      console.log(`  Run ${i+1}: ${elapsed}ms, removed=${result.removed}, clues=${clues}, valid=${valid}, solutions=${solCount}`);
    }
    
    const avgTime = times.reduce((a,b)=>a+b,0)/times.length;
    const avgRemovals = removals.reduce((a,b)=>a+b,0)/removals.length;
    const minRemovals = Math.min(...removals);
    const maxRemovals = Math.max(...removals);
    
    console.log(`  Average: ${avgTime.toFixed(0)}ms, avg removals=${avgRemovals.toFixed(1)}, range=[${minRemovals},${maxRemovals}]`);
  }
}

runTests().catch(console.error);