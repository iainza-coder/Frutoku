// Test the generation logic directly (same functions as in worker)
// This validates correctness without the worker wrapper

const fruits = ["🍎","🍌","🍇","🍊","🍓","🍒","🍉","🍐","🍍"];
const TILES = [null,null,null,null,null,null,null,null,null];

function idx(r,c){ return r*9+c; }
function isValid(b){
  for(let r=0;r<9;r++){ const s=new Set(); for(let c=0;c<9;c++){ const v=b[idx(r,c)]; if(v){ if(s.has(v)) return false; s.add(v); } } }
  for(let c=0;c<9;c++){ const s=new Set(); for(let r=0;r<9;r++){ const v=b[idx(r,c)]; if(v){ if(s.has(v)) return false; s.add(v); } } }
  for(let br=0;br<3;br++) for(let bc=0;bc<3;bc++){ const s=new Set(); for(let dr=0;dr<3;dr++) for(let dc=0;dc<3;dc++){ const v=b[idx(br*3+dr,bc*3+dc)]; if(v){ if(s.has(v)) return false; s.add(v); } } }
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
  return { puzzle, fixedArr, actualRemovals: removed };
}

function validatePuzzle(puzzle, fixedArr) {
  if (!puzzle || puzzle.length !== 81) return { valid: false, reason: 'Invalid puzzle length' };
  if (!fixedArr || fixedArr.length !== 81) return { valid: false, reason: 'Invalid fixedArr length' };
  
  for (let i = 0; i < 81; i++) {
    if ((puzzle[i] !== 0) !== fixedArr[i]) {
      return { valid: false, reason: 'Mismatch at ' + i + ': puzzle=' + puzzle[i] + ', fixed=' + fixedArr[i] };
    }
  }
  
  if (!isValid(puzzle)) return { valid: false, reason: 'Puzzle has invalid constraints' };
  
  const solutions = countSolutions(puzzle);
  if (solutions !== 1) return { valid: false, reason: 'Solutions: ' + solutions };
  
  const actualRemovals = fixedArr.filter(f => !f).length;
  const clues = 81 - actualRemovals;
  
  return { valid: true, actualRemovals, clues, solutions };
}

async function runTests() {
  console.log('=== Testing Puzzle Generation (Direct Function Call) ===\n');
  
  const difficulties = [
    { name: 'Easy', removals: 30 },
    { name: 'Medium', removals: 45 },
    { name: 'Hard', removals: 55 }
  ];
  
  for (const diff of difficulties) {
    console.log('--- ' + diff.name + ' (requested removals: ' + diff.removals + ') ---');
    
    let totalDuration = 0;
    let totalRemovals = 0;
    let allValid = true;
    
    for (let i = 0; i < 3; i++) {
      const start = Date.now();
      const { puzzle, fixedArr, actualRemovals } = genPuzzle(diff.removals);
      const duration = Date.now() - start;
      
      const validation = await validatePuzzle(puzzle, fixedArr);
      
      totalDuration += duration;
      totalRemovals += actualRemovals;
      
      console.log('  Run ' + (i+1) + ': ' + duration + 'ms, removed=' + actualRemovals + ', clues=' + (81-actualRemovals) + ', valid=' + validation.valid);
      if (!validation.valid) {
        console.log('    ERROR: ' + validation.reason);
        allValid = false;
      }
    }
    
    console.log('  Average: ' + (totalDuration/3) + 'ms, avg removals=' + (totalRemovals/3).toFixed(1) + '\n');
  }
  
  console.log('=== All tests completed ===');
}

runTests();