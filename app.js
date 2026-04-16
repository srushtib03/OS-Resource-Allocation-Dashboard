// --- TAB MANAGEMENT ---
function switchTab(event, tabId) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active-tab'));
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(tabId).classList.add('active-tab');
    event.currentTarget.classList.add('active');
}

// --- 1. CPU SCHEDULING LOGIC ---
let cpuProcessList = []; let cpuCounter = 1;

function addCPUProcess() {
    let pid = document.getElementById('cpu-pid').value || `P${cpuCounter}`;
    let arr = parseInt(document.getElementById('cpu-arrival').value);
    let burst = parseInt(document.getElementById('cpu-burst').value);
    if (isNaN(arr) || isNaN(burst) || burst <= 0) { alert("Invalid input."); return; }
    cpuProcessList.push({ pid, arrival: arr, burst, completed: false });
    cpuCounter++; updateCPUInputTable();
}

function addRandomCPUProcess() {
    cpuProcessList.push({ pid: `P${cpuCounter++}`, arrival: Math.floor(Math.random() * 5), burst: Math.floor(Math.random() * 10) + 2, completed: false });
    updateCPUInputTable();
}

function updateCPUInputTable() {
    let tbody = document.getElementById('cpu-input-list'); tbody.innerHTML = '';
    cpuProcessList.forEach(p => { tbody.innerHTML += `<tr><td>${p.pid}</td><td>${p.arrival}</td><td>${p.burst}</td></tr>`; });
}

function resetCPUSystem() {
    cpuProcessList = []; cpuCounter = 1; updateCPUInputTable();
    document.getElementById('ganttContainer').innerHTML = ''; 
    document.getElementById('avgWt').innerText = '0'; 
    document.getElementById('avgTat').innerText = '0';
    document.getElementById('totalTat').innerText = '0'; 
    document.getElementById('cpu-results-list').innerHTML = '';
}

let cpuSimInterval = null;

function runCPUSimulation() {
    if (cpuProcessList.length === 0) { alert("Add CPU processes!"); return; }
    cpuProcessList.forEach(p => p.completed = false);
    
    let algo = document.getElementById('cpuAlgorithm').value;
    let res;
    if (algo === 'FCFS') res = runFCFS(cpuProcessList);
    else if (algo === 'SJF') res = runSJF(cpuProcessList);
    else res = runRR(cpuProcessList, parseInt(document.getElementById('timeQuantum').value) || 2);
    
    animateGanttChart(res);
}

function animateGanttChart(res) {
    let container = document.getElementById('ganttContainer'); container.innerHTML = '';
    let resBody = document.getElementById('cpu-results-list'); resBody.innerHTML = '';
    
    document.getElementById('avgWt').innerText = '0';
    document.getElementById('avgTat').innerText = '0';
    document.getElementById('totalTat').innerText = '0';
    if (cpuSimInterval) clearInterval(cpuSimInterval);
    
    let timeline = res.timeline;
    if(timeline.length === 0) return;
    
    let totalTime = timeline[timeline.length - 1].end;
    let clock = 0; let blockIndex = 0; let activeDiv = null;

    cpuSimInterval = setInterval(() => {
        document.getElementById('sysClock').innerText = clock;

        if (blockIndex < timeline.length) {
            let block = timeline[blockIndex];
            
            // Check if we need a new block by looking at the index instead of the exact second
            if (!activeDiv || activeDiv.getAttribute('data-index') != blockIndex) {
                activeDiv = document.createElement('div');
                activeDiv.setAttribute('data-index', blockIndex); // Track the current block
                activeDiv.className = 'gantt-block';
                activeDiv.style.width = '0%';
                if (block.pid === 'IDLE') { activeDiv.style.backgroundColor = '#bdc3c7'; activeDiv.innerText = 'IDLE'; } 
                else {
                    let num = parseInt(block.pid.replace('P', '')) || 1;
                    let colors = ['#3498db', '#e67e22', '#9b59b6', '#1abc9c', '#f1c40f', '#e74c3c'];
                    activeDiv.style.backgroundColor = colors[num % colors.length]; activeDiv.innerText = block.pid;
                }
                container.appendChild(activeDiv);
            }

            if (activeDiv && totalTime > 0) activeDiv.style.width = `${((clock - block.start) / totalTime) * 100}%`;

            if (clock === block.end) {
                activeDiv.style.width = `${(block.duration / totalTime) * 100}%`;
                let timeMarker = document.createElement('span'); timeMarker.className = 'gantt-time'; timeMarker.innerText = block.end;
                activeDiv.appendChild(timeMarker);

                let completedProcess = res.details.find(p => p.pid === block.pid && p.ct === clock);
                if (completedProcess) {
                    resBody.innerHTML += `<tr><td>${completedProcess.pid}</td><td>${completedProcess.arrival}</td><td>${completedProcess.burst}</td><td><strong>${completedProcess.ct}</strong></td><td>${completedProcess.tat}</td><td>${completedProcess.wt}</td></tr>`;
                }
                blockIndex++;
            }
        }
        if (clock >= totalTime) {
            clearInterval(cpuSimInterval);
            document.getElementById('avgWt').innerText = res.avgWt;
            document.getElementById('avgTat').innerText = res.avgTat;
            document.getElementById('totalTat').innerText = res.totalTat;
            document.getElementById('sysClock').innerText = clock + " (Finished)";
        } else clock++;
    }, 1000);
}

// Update the reset button to clear the clock too
const originalReset = resetCPUSystem;
resetCPUSystem = function() {
    if(cpuSimInterval) clearInterval(cpuSimInterval);
    document.getElementById('sysClock').innerText = '0';
    originalReset();
}

// --- 2. MEMORY ALLOCATION LOGIC ---
function runMemorySimulation() {
    let numBlocks = parseInt(document.getElementById('numBlocks').value);
    let blockStr = document.getElementById('blockSizes').value;
    let numProcesses = parseInt(document.getElementById('numProcesses').value);
    let processStr = document.getElementById('processSizes').value;

    let blockSizes = blockStr.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n));
    let processSizes = processStr.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n));

    if (blockSizes.length !== numBlocks) { alert(`Expected ${numBlocks} blocks, got ${blockSizes.length}!`); return; }
    if (processSizes.length !== numProcesses) { alert(`Expected ${numProcesses} processes, got ${processSizes.length}!`); return; }

    let algo = document.getElementById('memoryAlgorithm').value;
    let res;
    
    if (algo === 'FirstFit') res = runFirstFit(blockSizes, processSizes);
    else if (algo === 'BestFit') res = runBestFit(blockSizes, processSizes);
    else if (algo === 'WorstFit') res = runWorstFit(blockSizes, processSizes);
    else res = runNextFit(blockSizes, processSizes);

    let tbody = document.getElementById('mem-results-list');
    tbody.innerHTML = '';
    res.results.forEach(r => {
        tbody.innerHTML += `<tr><td>${r.pid}</td><td>${r.pSize}</td><td>${r.blockId}</td><td>${r.remaining}</td></tr>`;
    });

    let container = document.getElementById('memoryContainer');
    container.innerHTML = '';
    let totalMemory = blockSizes.reduce((a, b) => a + b, 0);

    res.blocks.forEach(b => {
        let blockDiv = document.createElement('div');
        blockDiv.className = 'memory-block';
        blockDiv.style.width = `${(b.originalSize / totalMemory) * 100}%`;
        blockDiv.style.border = '2px solid #2c3e50';
        blockDiv.style.background = '#ecf0f1';
        blockDiv.style.justifyContent = 'flex-start';
        blockDiv.style.position = 'relative';

        let header = document.createElement('div');
        header.innerText = `B${b.originalId} (${b.originalSize})`;
        header.style.background = '#bdc3c7';
        header.style.width = '100%';
        header.style.padding = '2px 0';
        header.style.color = '#2c3e50';
        header.style.textAlign = 'center';
        blockDiv.appendChild(header);

        let usedSpace = b.originalSize - b.currentSize;
        if (usedSpace > 0) {
            let usedDiv = document.createElement('div');
            usedDiv.style.height = `${(usedSpace / b.originalSize) * 100}%`; 
            usedDiv.style.width = '100%';
            usedDiv.style.background = '#3498db';
            usedDiv.style.color = 'white';
            usedDiv.style.display = 'flex';
            usedDiv.style.alignItems = 'center';
            usedDiv.style.justifyContent = 'center';
            usedDiv.innerText = b.allocations.join(', ');
            usedDiv.style.position = 'absolute';
            usedDiv.style.bottom = '0';
            blockDiv.appendChild(usedDiv);
        }
        container.appendChild(blockDiv);
    });
}

// --- 3. DISK SCHEDULING LOGIC ---
let diskChartInstance = null;

function runDiskSimulation() {
    let str = document.getElementById('diskRequests').value;
    let head = parseInt(document.getElementById('initialHead').value);
    let diskSize = parseInt(document.getElementById('diskSize').value) || 200;
    let timePerCyl = parseFloat(document.getElementById('timePerCyl').value) || 2;
    // Capture the new direction value
    let direction = document.getElementById('diskDirection').value; 
    
    if (isNaN(head)) { alert("Enter valid initial head."); return; }
    let reqs = str ? str.split(',').map(Number).filter(n => !isNaN(n)) : [];
    if (reqs.length === 0) { alert("Enter valid queue."); return; }
    
    let algo = document.getElementById('diskAlgorithm').value;
    let maxTrack = diskSize - 1; 
    let res;

    // Pass the direction variable to the directional algorithms
    if (algo === 'FCFS') res = runDiskFCFS(head, reqs);
    else if (algo === 'SSTF') res = runDiskSSTF(head, reqs);
    else if (algo === 'SCAN') res = runDiskSCAN(head, reqs, maxTrack, direction);
    else if (algo === 'CSCAN') res = runDiskCSCAN(head, reqs, maxTrack, direction);
    else if (algo === 'LOOK') res = runDiskLOOK(head, reqs, direction);
    else res = runDiskCLOOK(head, reqs, direction);
    
    // ... rest of the function remains the same ...
    
    document.getElementById('seekSequence').innerText = res.sequence.join(' -> ');
    document.getElementById('seekDistance').innerText = res.seekDistance;
    document.getElementById('calculatedSeekTime').innerText = (res.seekDistance * timePerCyl).toFixed(2);
    
    let ctx = document.getElementById('diskChart').getContext('2d');
    if (diskChartInstance) diskChartInstance.destroy();
    diskChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: res.sequence.map((_, i) => `Step ${i}`),
            datasets: [{ label: 'Disk Head', data: res.sequence, borderColor: '#e74c3c', backgroundColor: 'rgba(231, 76, 60, 0.2)', borderWidth: 2, pointRadius: 5, fill: false }]
        },
        options: { responsive: true, maintainAspectRatio: false, indexAxis: 'y', scales: { x: { min: 0, max: maxTrack } }, plugins: { legend: { display: false } } }
    });
}

// --- 4. RESOURCE ALLOCATION (BANKER'S ALGORITHM) LOGIC ---
let resProcessList = []; let resCounter = 0;

function addResourceProcess() {
    let pid = document.getElementById('res-pid').value || `P${resCounter}`;
    let allocStr = document.getElementById('res-alloc').value;
    let maxStr = document.getElementById('res-max').value;
    let alloc = allocStr.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n));
    let max = maxStr.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n));
    if (alloc.length !== 3 || max.length !== 3) { alert("Please enter exactly 3 numbers (for A, B, C) separated by commas."); return; }
    resProcessList.push({ pid, alloc, max }); resCounter++; updateResInputTable();
}

function updateResInputTable() {
    let tbody = document.getElementById('res-input-list'); tbody.innerHTML = '';
    resProcessList.forEach(p => { tbody.innerHTML += `<tr><td>${p.pid}</td><td>${p.alloc.join(', ')}</td><td>${p.max.join(', ')}</td></tr>`; });
}

function resetResourceSystem() {
    resProcessList = []; resCounter = 0; updateResInputTable();
    document.getElementById('res-matrix-list').innerHTML = '';
    document.getElementById('initAvailable').innerText = '-';
    document.getElementById('systemStatus').innerText = '-';
    document.getElementById('safeSequence').innerText = '-';
}

function runBankersAlgorithm() {
    let totalStr = document.getElementById('totalResources').value;
    let totalRes = totalStr.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n));
    if (totalRes.length !== 3 || resProcessList.length === 0) { alert("Ensure Total Resources has 3 values and processes are added."); return; }
    let n = resProcessList.length; let m = 3; let allocSum = [0, 0, 0];
    
    resProcessList.forEach(p => {
        p.need = [p.max[0] - p.alloc[0], p.max[1] - p.alloc[1], p.max[2] - p.alloc[2]];
        allocSum[0] += p.alloc[0]; allocSum[1] += p.alloc[1]; allocSum[2] += p.alloc[2];
    });

    let available = [totalRes[0] - allocSum[0], totalRes[1] - allocSum[1], totalRes[2] - allocSum[2]];
    document.getElementById('initAvailable').innerText = `[${available.join(', ')}]`;

    let work = [...available]; let finish = new Array(n).fill(false);
    let safeSeq = []; let count = 0;

    while (count < n) {
        let found = false;
        for (let p = 0; p < n; p++) {
            if (!finish[p]) {
                let process = resProcessList[p];
                if (process.need[0] <= work[0] && process.need[1] <= work[1] && process.need[2] <= work[2]) {
                    work[0] += process.alloc[0]; work[1] += process.alloc[1]; work[2] += process.alloc[2];
                    safeSeq.push(process.pid); finish[p] = true; found = true; count++;
                }
            }
        }
        if (!found) break; 
    }

    let statusEl = document.getElementById('systemStatus');
    let seqEl = document.getElementById('safeSequence');
    
    if (count === n) {
        statusEl.innerText = "✅ SAFE STATE (No Deadlock)"; statusEl.style.color = "#2ecc71";
        seqEl.innerText = safeSeq.join(' ➔ ');
    } else {
        statusEl.innerText = "❌ UNSAFE STATE (Deadlock Danger!)"; statusEl.style.color = "#e74c3c";
        seqEl.innerText = "None - System will halt."; seqEl.style.color = "#e74c3c";
    }

    let resBody = document.getElementById('res-matrix-list'); resBody.innerHTML = '';
    resProcessList.forEach(p => {
        resBody.innerHTML += `<tr><td>${p.pid}</td><td>${p.alloc.join(' ')}</td><td>${p.max.join(' ')}</td><td style="font-weight: bold; color: #e67e22;">${p.need.join(' ')}</td></tr>`;
    });
}