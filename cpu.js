function runFCFS(processes) {
    let queue = [...processes].sort((a, b) => a.arrival - b.arrival);
    let currentTime = 0, timeline = [], totalWT = 0, totalTAT = 0;

    queue.forEach(p => {
        if (currentTime < p.arrival) {
            timeline.push({ pid: 'IDLE', start: currentTime, end: p.arrival, duration: p.arrival - currentTime });
            currentTime = p.arrival;
        }
        let start = currentTime, end = currentTime + p.burst;
        
        p.ct = end; 
        p.tat = p.ct - p.arrival; 
        p.wt = p.tat - p.burst; 
        
        totalTAT += p.tat; totalWT += p.wt;
        timeline.push({ pid: p.pid, start: start, end: end, duration: p.burst });
        currentTime = end;
    });
    return { timeline, totalTat: totalTAT, avgWt: (totalWT / processes.length).toFixed(2), avgTat: (totalTAT / processes.length).toFixed(2), details: queue };
}

function runSJF(processes) {
    let queue = [...processes].sort((a, b) => a.arrival - b.arrival);
    let currentTime = 0, timeline = [], completed = 0, n = processes.length, totalWT = 0, totalTAT = 0;
    let completedProcesses = [];

    while (completed < n) {
        let available = queue.filter(p => p.arrival <= currentTime && !p.completed);
        if (available.length > 0) {
            available.sort((a, b) => a.burst - b.burst);
            let p = available[0];
            let start = currentTime, end = currentTime + p.burst;
            
            p.ct = end; p.tat = p.ct - p.arrival; p.wt = p.tat - p.burst;
            
            totalTAT += p.tat; totalWT += p.wt;
            timeline.push({ pid: p.pid, start: start, end: end, duration: p.burst });
            currentTime = end;
            p.completed = true; completed++;
            completedProcesses.push(p);
        } else {
            let nextArrival = queue.find(p => !p.completed).arrival;
            timeline.push({ pid: 'IDLE', start: currentTime, end: nextArrival, duration: nextArrival - currentTime });
            currentTime = nextArrival;
        }
    }
    return { timeline, totalTat: totalTAT, avgWt: (totalWT / n).toFixed(2), avgTat: (totalTAT / n).toFixed(2), details: completedProcesses };
}

function runRR(processes, quantum) {
    let queue = [], time = 0, timeline = [], completed = 0;
    let n = processes.length, totalWT = 0, totalTAT = 0;
    let remaining = processes.map(p => ({ ...p, remBurst: p.burst })).sort((a, b) => a.arrival - b.arrival);
    let completedProcesses = [];
    
    let i = 0;
    while(completed < n) {
        while(i < n && remaining[i].arrival <= time) { queue.push(remaining[i]); i++; }
        if(queue.length > 0) {
            let p = queue.shift();
            let execTime = Math.min(p.remBurst, quantum);
            let start = time;
            time += execTime;
            p.remBurst -= execTime;
            timeline.push({ pid: p.pid, start: start, end: time, duration: execTime });
            
            while(i < n && remaining[i].arrival <= time) { queue.push(remaining[i]); i++; }
            
            if(p.remBurst > 0) {
                queue.push(p);
            } else {
                p.ct = time; p.tat = p.ct - p.arrival; p.wt = p.tat - p.burst;
                totalTAT += p.tat; totalWT += p.wt;
                completed++;
                completedProcesses.push(p);
            }
        } else {
            if(i < n) {
                let nextArr = remaining[i].arrival;
                timeline.push({ pid: 'IDLE', start: time, end: nextArr, duration: nextArr - time });
                time = nextArr;
            }
        }
    }
    return { timeline, totalTat: totalTAT, avgWt: (totalWT / n).toFixed(2), avgTat: (totalTAT / n).toFixed(2), details: completedProcesses };
}