// js/sim.js

const SIM_TOTAL_MEM = 1000;
let simUsedMem = 0;
let simClock = 0;
let simIsRunning = false;
let simInterval = null;
let simPidCount = 1;

let simProcesses = [];
let simReadyQueue = [];
let simMemWaitQueue = []; 
let simDiskQueue = [];    
let simCpuActive = null;

// ==========================================
// ⚙️ DEVICE NAMES UPDATED HERE:
const OS_DEVICES = ['Resource 1', 'Resource 2', 'Resource 3']; 
// ==========================================

let deviceLocks = {}; 
OS_DEVICES.forEach(dev => deviceLocks[dev] = null); 
let processWaitMap = {}; 

let currentSimMode = 'safe'; 

function setSimMode(mode) {
    currentSimMode = mode;
    
    let btnSafe = document.getElementById('mode-safe');
    let btnDeadlock = document.getElementById('mode-deadlock');
    let btnForce = document.getElementById('btn-force-deadlock');
    
    if (mode === 'safe') {
        btnSafe.style.background = '#27ae60';
        btnSafe.style.color = 'white';
        btnSafe.style.borderColor = '#f1c40f';
        
        btnDeadlock.style.background = '#34495e';
        btnDeadlock.style.color = '#bdc3c7';
        btnDeadlock.style.borderColor = 'transparent';
        
        if(btnForce) btnForce.style.display = 'none'; 
    } else {
        btnDeadlock.style.background = '#c0392b';
        btnDeadlock.style.color = 'white';
        btnDeadlock.style.borderColor = '#f1c40f';
        
        btnSafe.style.background = '#34495e';
        btnSafe.style.color = '#bdc3c7';
        btnSafe.style.borderColor = 'transparent';
        
        if(btnForce) btnForce.style.display = 'inline-block'; 
    }
    
    resetSystemSim();
    simLog(`🔄 OS Switched to ${mode.toUpperCase()} MODE.`);
}

class SimProcess {
    constructor(cpuTime = null, memReq = null) {
        this.pid = `P${simPidCount++}`;
        this.state = 'New';
        
        this.cpuTime = cpuTime !== null ? cpuTime : Math.floor(Math.random() * 2) + 1; 
        this.memReq = memReq !== null ? memReq : Math.floor(Math.random() * 300) + 100; 
        
        let shuffledDevices = [...OS_DEVICES].sort(() => 0.5 - Math.random());
        this.reqDevice1 = shuffledDevices[0];
        
        this.reqDevice2 = (currentSimMode === 'safe') ? null : shuffledDevices[1]; 
        
        this.holdsDevice1 = false;
        this.holdsDevice2 = false;
        
        this.deviceTime = 20; 
        this.hasUsedDevices = false;
    }
}

function forceGuaranteedDeadlock() {
    let pA = new SimProcess(1, 100);
    pA.reqDevice1 = OS_DEVICES[0]; // Resource 1
    pA.reqDevice2 = OS_DEVICES[1]; // Resource 2
    
    let pB = new SimProcess(1, 100);
    pB.reqDevice1 = OS_DEVICES[1]; // Resource 2
    pB.reqDevice2 = OS_DEVICES[0]; // Resource 1

    simProcesses.push(pA, pB);
    simUsedMem += (pA.memReq + pB.memReq);
    pA.state = 'Ready'; pB.state = 'Ready';
    simReadyQueue.push(pA, pB);
    
    updateSimUI();
    simLog("☠️ Guaranteed Deadlock processes injected! Wait for them to hit I/O...");
    if(!simIsRunning) toggleSystemSim();
}

function fetchProcessesFromAlgorithms() {
    let cpuProcs = (typeof cpuProcessList !== 'undefined') ? cpuProcessList : [];
    let memInput = document.getElementById('processSizes');
    let memSizes = memInput ? memInput.value.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n)) : [];

    if (cpuProcs.length === 0 && memSizes.length === 0) {
        alert("No processes found! Please add processes in the CPU or Memory tabs first.");
        return;
    }

    let maxLen = Math.max(cpuProcs.length, memSizes.length);
    let importedCount = 0;

    for (let i = 0; i < maxLen; i++) {
        let cpuTime = (i < cpuProcs.length) ? cpuProcs[i].burst : Math.floor(Math.random() * 2) + 1;
        let memReq = (i < memSizes.length) ? memSizes[i] : Math.floor(Math.random() * 300) + 100;
        
        let simP = new SimProcess(cpuTime, memReq);
        if (i < cpuProcs.length && cpuProcs[i].pid) {
            simP.pid = cpuProcs[i].pid + " (Import)";
        }
        
        simProcesses.push(simP);
        
        if (simUsedMem + simP.memReq <= SIM_TOTAL_MEM) {
            simUsedMem += simP.memReq;
            simP.state = 'Ready';
            simReadyQueue.push(simP);
            simLog(`✅ Pool-Based Alloc: ${simP.memReq}MB given to ${simP.pid}.`);
        } else {
            simP.state = 'Waiting (Mem)';
            simMemWaitQueue.push(simP);
        }
        importedCount++;
    }
    
    updateSimUI();
    simLog(`📥 System fetch complete: ${importedCount} processes imported.`);
}

function addSystemProcess() {
    let p = new SimProcess();
    simProcesses.push(p);
    let needsStr = p.reqDevice2 ? `${p.reqDevice1} & ${p.reqDevice2}` : `${p.reqDevice1}`;
    simLog(`➕ New Process ${p.pid} generated. Needs ${needsStr}.`);
    
    if (simUsedMem + p.memReq <= SIM_TOTAL_MEM) {
        simUsedMem += p.memReq;
        p.state = 'Ready';
        simReadyQueue.push(p);
    } else {
        p.state = 'Waiting (Mem)';
        simMemWaitQueue.push(p);
    }
    updateSimUI();
}

function addManualSystemProcess() {
    let cpu = parseInt(document.getElementById('sim-custom-cpu').value);
    let mem = parseInt(document.getElementById('sim-custom-mem').value);
    if (isNaN(cpu) || cpu <= 0 || isNaN(mem) || mem <= 0) {
        alert("Valid positive numbers required."); return;
    }
    let p = new SimProcess(cpu, mem);
    simProcesses.push(p);
    let needsStr = p.reqDevice2 ? `${p.reqDevice1} & ${p.reqDevice2}` : `${p.reqDevice1}`;
    simLog(`➕ Custom Process ${p.pid} generated. Needs ${needsStr}.`);
    
    if (simUsedMem + p.memReq <= SIM_TOTAL_MEM) {
        simUsedMem += p.memReq;
        p.state = 'Ready';
        simReadyQueue.push(p);
    } else {
        p.state = 'Waiting (Mem)';
        simMemWaitQueue.push(p);
    }
    updateSimUI();
}

function toggleSystemSim() {
    if (simIsRunning) { 
        clearInterval(simInterval); 
        simIsRunning = false; 
        simLog("⏸ Paused."); 
    } 
    else { 
        simInterval = setInterval(simTick, 1000); 
        simIsRunning = true; 
        simLog("▶ Running..."); 
        document.getElementById('deadlock-modal').style.display = 'none';
    }
}

function resetSystemSim() {
    clearInterval(simInterval);
    simIsRunning = false; simClock = 0; simUsedMem = 0; simPidCount = 1;
    simProcesses = []; simReadyQueue = []; simMemWaitQueue = []; simDiskQueue = [];
    simCpuActive = null;
    
    deviceLocks = {}; 
    OS_DEVICES.forEach(dev => deviceLocks[dev] = null);
    
    processWaitMap = {};
    document.getElementById('sim-clock-display').innerText = 0;
    document.getElementById('sim-logs').innerHTML = "";
    document.getElementById('deadlock-modal').style.display = 'none';
    updateSimUI();
}

function simTick() {
    if(!simIsRunning) return;
    simClock++;
    document.getElementById('sim-clock-display').innerText = simClock;

    for (let i = simMemWaitQueue.length - 1; i >= 0; i--) {
        let p = simMemWaitQueue[i];
        if (simUsedMem + p.memReq <= SIM_TOTAL_MEM) {
            simUsedMem += p.memReq;
            p.state = 'Ready';
            simReadyQueue.push(p);
            simMemWaitQueue.splice(i, 1);
            simLog(`✅ ${p.pid} acquired ${p.memReq}MB RAM.`);
        }
    }

    if (simCpuActive) {
        simCpuActive.cpuTime--;
        
        if (!simCpuActive.hasUsedDevices && simCpuActive.cpuTime <= 0) {
            simLog(`⏸ ${simCpuActive.pid} needs devices. Leaving CPU.`);
            simCpuActive.state = `Waiting for Devices`;
            simDiskQueue.push(simCpuActive);
            simCpuActive = null;
        } 
        else if (simCpuActive.hasUsedDevices && simCpuActive.cpuTime <= 0) {
            simCpuActive.state = 'Terminated';
            simUsedMem -= simCpuActive.memReq; 
            simLog(`🛑 ${simCpuActive.pid} Terminated. RAM returned to pool.`);
            simCpuActive = null;
        }
    }
    if (!simCpuActive && simReadyQueue.length > 0) {
        simCpuActive = simReadyQueue.shift();
        simCpuActive.state = 'Running';
    }

    for (let i = 0; i < simDiskQueue.length; i++) {
        let p = simDiskQueue[i];
        
        // Try Device 1
        if (!p.holdsDevice1) {
            if (deviceLocks[p.reqDevice1] === null) {
                deviceLocks[p.reqDevice1] = p;
                p.holdsDevice1 = true;
                delete processWaitMap[p.pid];
                simLog(`🔒 ${p.pid} locked ${p.reqDevice1}.`);
            } else {
                processWaitMap[p.pid] = p.reqDevice1; 
                p.state = `Waiting (${p.reqDevice1})`;
            }
        }
        // FIX APPLIED HERE: "else if" forces the process to wait until the next tick to grab device 2
        else if (p.holdsDevice1 && !p.holdsDevice2) {
            if (p.reqDevice2 === null) {
                p.holdsDevice2 = true; 
            } else {
                if (deviceLocks[p.reqDevice2] === null) {
                    deviceLocks[p.reqDevice2] = p;
                    p.holdsDevice2 = true;
                    delete processWaitMap[p.pid];
                    simLog(`🔒 ${p.pid} locked ${p.reqDevice2}.`);
                } else {
                    processWaitMap[p.pid] = p.reqDevice2; 
                    p.state = `Holding ${p.reqDevice1}, Waiting ${p.reqDevice2}`;
                }
            }
        }

        // Execute I/O if both are held
        if (p.holdsDevice1 && p.holdsDevice2) {
            p.state = `Using Devices`;
            p.deviceTime--;
            if (p.deviceTime <= 0) {
                deviceLocks[p.reqDevice1] = null;
                if(p.reqDevice2) deviceLocks[p.reqDevice2] = null;
                p.holdsDevice1 = false;
                p.holdsDevice2 = false;
                p.hasUsedDevices = true;
                p.state = 'Ready';
                
                simLog(`🔓 ${p.pid} finished I/O and released devices.`);
                simReadyQueue.push(simDiskQueue.splice(i, 1)[0]);
                i--; 
            }
        }
    }

    updateSimUI();
    detectDeadlock();
}

function detectDeadlock() {
    let isDeadlock = false;
    let deadlockedPids = [];

    for (let pid in processWaitMap) {
        let currentPid = pid;
        let chain = new Set();
        
        while (currentPid) {
            if (chain.has(currentPid)) {
                isDeadlock = true;
                deadlockedPids = Array.from(chain);
                break;
            }
            chain.add(currentPid);
            
            let waitingForDevice = processWaitMap[currentPid];
            let holder = deviceLocks[waitingForDevice];
            currentPid = holder ? holder.pid : null;
        }
        if (isDeadlock) break;
    }

    let alertModal = document.getElementById('deadlock-modal');
    if (isDeadlock) {
        clearInterval(simInterval); 
        simIsRunning = false;
        
        drawDeadlockGraph(deadlockedPids); 
        
        alertModal.style.display = 'flex';
        simLog(`<span style="color:#e74c3c">💥 SYSTEM HALTED: Deadlock occurred.</span>`);

        document.querySelectorAll('.sim-3d-block').forEach(block => {
            if (deadlockedPids.some(pid => block.innerText.includes(pid))) {
                block.classList.add('deadlocked-block');
            }
        });
    }
}

function resolveDeadlock() {
    if (simDiskQueue.length > 0) {
        let victimIndex = Math.floor(Math.random() * simDiskQueue.length);
        let victim = simDiskQueue.splice(victimIndex, 1)[0];
        
        if (victim.holdsDevice1) deviceLocks[victim.reqDevice1] = null;
        if (victim.holdsDevice2 && victim.reqDevice2) deviceLocks[victim.reqDevice2] = null;
        delete processWaitMap[victim.pid];
        
        simUsedMem -= victim.memReq;
        victim.state = 'Terminated (Preempted)';
        simLog(`🔪 Deadlock Resolved: ${victim.pid} preempted.`);
        
        document.getElementById('deadlock-modal').style.display = 'none';
        
        simInterval = setInterval(simTick, 1000);
        simIsRunning = true;
        updateSimUI();
    }
}

function updateSimUI() {
    let memPct = (simUsedMem / SIM_TOTAL_MEM) * 100;
    document.getElementById('sim-mem-fill').style.width = `${memPct}%`;
    document.getElementById('sim-mem-fill').style.background = memPct > 80 ? 'linear-gradient(90deg, #e74c3c, #c0392b)' : 'linear-gradient(90deg, #3498db, #2980b9)';
    document.getElementById('sim-mem-text').innerText = `${simUsedMem}MB / ${SIM_TOTAL_MEM}MB`;
    document.getElementById('sim-mem-wait').innerText = simMemWaitQueue.length > 0 ? `⚠️ ${simMemWaitQueue.length} process(es) waiting for memory pool` : '';

    const renderBox = (p, colorClass) => `<div class="sim-3d-block ${colorClass}" data-pid="${p.pid}">${p.pid}<br><small>${p.cpuTime > 0 ? p.cpuTime + 's' : p.deviceTime + 's'}</small></div>`;
    
    document.getElementById('sim-cpu-active').innerHTML = simCpuActive ? renderBox(simCpuActive, 'bg-Running') : '<span style="color:#7f8c8d;">Idle</span>';
    document.getElementById('sim-ready-queue').innerHTML = simReadyQueue.map(p => renderBox(p, 'bg-Ready')).join('') || '<span style="color:#7f8c8d;">Empty</span>';
    
    let activeIO = [];
    OS_DEVICES.forEach(dev => {
        if(deviceLocks[dev] && !activeIO.includes(deviceLocks[dev])) {
            activeIO.push(deviceLocks[dev]);
        }
    });
    
    document.getElementById('sim-disk-active').innerHTML = activeIO.length > 0 ? activeIO.map(p => renderBox(p, 'bg-Disk')).join('') : '<span style="color:#7f8c8d;">Idle</span>';
    
    let waitingIO = simDiskQueue.filter(p => !activeIO.includes(p));
    document.getElementById('sim-disk-queue').innerHTML = waitingIO.map(p => renderBox(p, 'bg-Waiting')).join('') || '<span style="color:#7f8c8d;">Empty</span>';

    document.getElementById('sim-table-body').innerHTML = simProcesses.map(p => {
        let stateColor = p.state.includes('Ready') ? '#f39c12' : p.state.includes('Running') ? '#2ecc71' : p.state.includes('Wait') || p.state.includes('Holding') ? '#e74c3c' : '#95a5a6';
        return `<tr>
            <td><strong>${p.pid}</strong></td>
            <td style="color: ${stateColor}; font-weight: bold;">${p.state}</td>
            <td>${p.cpuTime > 0 ? p.cpuTime + 's' : '-'}</td>
            <td>${p.memReq}MB</td>
        </tr>`;
    }).join('');
}

function simLog(msg) {
    let logs = document.getElementById('sim-logs');
    logs.innerHTML += `<div style="border-bottom: 1px dashed #333; padding: 3px 0;">[${simClock}s] ${msg}</div>`;
    logs.scrollTop = logs.scrollHeight;
}

function drawDeadlockGraph(pids) {
    const canvas = document.getElementById('deadlockGraph');
    if(!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if(pids.length < 2) return;

    let p1 = pids[0];
    let p2 = pids[1];

    let waitDevice1 = processWaitMap[p1] || OS_DEVICES[1];
    let holdDevice1 = null; 
    for (let device in deviceLocks) { if (deviceLocks[device] && deviceLocks[device].pid === p1) holdDevice1 = device; }
    
    let waitDevice2 = processWaitMap[p2] || OS_DEVICES[0];
    let holdDevice2 = null; 
    for (let device in deviceLocks) { if (deviceLocks[device] && deviceLocks[device].pid === p2) holdDevice2 = device; }

    let r1Text = holdDevice1 || OS_DEVICES[0];
    let r2Text = holdDevice2 || OS_DEVICES[1];

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const rw = 120, rh = 50; 

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

    ctx.fillStyle = '#bdc3c7'; ctx.fillRect(cx - rw/2, 30, rw, rh); ctx.strokeRect(cx - rw/2, 30, rw, rh);
    ctx.fillStyle = 'black'; ctx.font = 'bold 16px Arial'; ctx.fillText(r1Text, cx, 30 + rh/2);

    ctx.fillStyle = '#bdc3c7'; ctx.fillRect(cx - rw/2, canvas.height - 30 - rh, rw, rh); ctx.strokeRect(cx - rw/2, canvas.height - 30 - rh, rw, rh);
    ctx.fillStyle = 'black'; ctx.fillText(r2Text, cx, canvas.height - 30 - rh/2);

    ctx.beginPath(); ctx.ellipse(90, cy, 60, 35, 0, 0, 2 * Math.PI);
    ctx.fillStyle = '#a8e6cf'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'black'; ctx.fillText(p1, 90, cy);

    ctx.beginPath(); ctx.ellipse(canvas.width - 90, cy, 60, 35, 0, 0, 2 * Math.PI);
    ctx.fillStyle = '#a8e6cf'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'black'; ctx.fillText(p2, canvas.width - 90, cy);

    drawArrow(ctx, cx - rw/2, 55, 110, cy - 25, "Assigned to"); 
    drawArrow(ctx, 110, cy + 25, cx - rw/2, canvas.height - 55, "Waiting for"); 
    drawArrow(ctx, cx + rw/2, canvas.height - 55, canvas.width - 110, cy + 25, "Assigned to"); 
    drawArrow(ctx, canvas.width - 110, cy - 25, cx + rw/2, 55, "Waiting for"); 
}

function drawArrow(ctx, fromx, fromy, tox, toy, text) {
    const headlen = 12; 
    const angle = Math.atan2(toy - fromy, tox - fromx);
    
    ctx.beginPath(); ctx.moveTo(fromx, fromy); ctx.lineTo(tox, toy);
    ctx.lineTo(tox - headlen * Math.cos(angle - Math.PI / 6), toy - headlen * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(tox, toy);
    ctx.lineTo(tox - headlen * Math.cos(angle + Math.PI / 6), toy - headlen * Math.sin(angle + Math.PI / 6));
    ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 2; ctx.stroke();

    ctx.fillStyle = '#e74c3c'; ctx.font = 'bold 12px Arial';
    ctx.fillText(text, (fromx + tox)/2, (fromy + toy)/2 - 15);
}

// Set initial UI state
setSimMode('safe');