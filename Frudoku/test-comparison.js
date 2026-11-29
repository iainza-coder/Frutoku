// Compare original sync vs worker generation performance

// Original sync algorithm (from index.html before worker changes)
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
function genPuzzleSync(removals) {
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

const { Worker } = require('worker_threads');
const path = require('path');
const fs = require('fs');

// Worker code
const workerCode = `
const { parentPort } = require('worker_threads');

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

parentPort.on("message", (msg) => {
  if (msg.type !== 'generate') return;
  const { removals, requestId } = msg;
  const start = performance.now();
  try {
    const result = genPuzzle(removals);
    parentPort.postMessage({
      type: 'result',
      requestId,
      puzzle: result.puzzle,
      fixedArr: result.fixedArr,
      duration: performance.now() - start,
      actualRemovals: result.actualRemovals
    });
  } catch (err) {
    parentPort.postMessage({ type: 'error', requestId, message: err.message });
  }
});
`;

const workerPath = path.join(__dirname, 'extracted-worker.js');
fs.writeFileSync(workerPath, workerCode);

async function testWorkerGeneration(removals, runs = 3) {
  const results = [];
  
  for (let i = 0; i < runs; i++) {
    const result = await new Promise((resolve, reject) => {
      const worker = new Worker(workerPath);
      const requestId = Date.now() + i;
      
      worker.on('message', (msg) => {
        if (msg.type === 'result') {
          worker.terminate();
          resolve(msg);
        } else if (msg.type === 'error') {
          worker.terminate();
          reject(new Error(msg.message));
        }
      });
      
      worker.on('error', (err) => {
        reject(err);
      });
      
      worker.on('exit', (code) => {
        if (code !== 0) {
          reject(new Error('Worker exited with code ' + code));
        }
      });
      
      worker.postMessage({ type: 'generate', removals, requestId });
    });
    
    results.push(result);
  }
  
  return results;
}

function testSyncGeneration(removals, runs = 3) {
  const results = [];
  
  for (let i = 0; i < runs; i++) {
    const start = performance.now();
    const result = genPuzzleSync(removals);
    const duration = performance.now() - start;
    results.push({ ...result, duration });
  }
  
  return results;
}

async function runComparison() {
  console.log('=== Sync vs Worker Generation Comparison ===\n');
  
  const difficulties = [
    { name: 'Easy', removals: 30 },
    { name: 'Medium', removals: 45 },
    { name: 'Hard', removals: 55 }
  ];
  
  for (const diff of difficulties) {
    console.log('--- ' + diff.name + ' (requested removals: ' + diff.removals + ') ---');
    
    // Test sync
    console.log('  Synchronous (blocks main thread):');
    const syncResults = testSyncGeneration(diff.removals, 3);
    let syncTotalDuration = 0;
    let syncTotalRemovals = 0;
    for (let i = 0; i < syncResults.length; i++) {
      const { duration, actualRemovals } = syncResults[i];
      syncTotalDuration += duration;
      syncTotalRemovals += actualRemovals;
      console.log('    Run ' + (i+1) + ': ' + duration.toFixed(0) + 'ms, removed=' + actualRemovals + ', clues=' + (81-actualRemovals));
    }
    console.log('    Average: ' + (syncTotalDuration/syncResults.length).toFixed(0) + 'ms, avg removals=' + (syncTotalRemovals/syncResults.length).toFixed(1));
    
    // Test worker
    console.log('  Web Worker (non-blocking):');
    const workerResults = await testWorkerGeneration(diff.removals, 3);
    let workerTotalDuration = 0;
    let workerTotalRemovals = 0;
    for (let i = 0; i < workerResults.length; i++) {
      const { duration, actualRemovals } = workerResults[i];
      workerTotalDuration += duration;
      workerTotalRemovals += actualRemovals;
      console.log('    Run ' + (i+1) + ': ' + duration.toFixed(0) + 'ms, removed=' + actualRemovals + ', clues=' + (81-actualRemovals));
    }
    console.log('    Average: ' + (workerTotalDuration/workerResults.length).toFixed(0) + 'ms, avg removals=' + (workerTotalRemovals/workerResults.length).toFixed(1));
    
    console.log('');
  }
  
  console.log('=== Comparison Complete ===');
}

runComparison().catch(console.error);