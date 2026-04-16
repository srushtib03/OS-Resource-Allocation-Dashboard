// js/disk.js

function calculateSeek(sequence) {
    let time = 0;
    for (let i = 0; i < sequence.length - 1; i++) time += Math.abs(sequence[i] - sequence[i+1]);
    return time;
}

function runDiskFCFS(head, reqs) {
    let seq = [head, ...reqs];
    return { sequence: seq, seekDistance: calculateSeek(seq) };
}

function runDiskSSTF(head, reqs) {
    let seq = [head], pending = [...reqs], curr = head;
    while (pending.length > 0) {
        let minDiff = Infinity, closestIdx = 0;
        for (let i = 0; i < pending.length; i++) {
            let diff = Math.abs(curr - pending[i]);
            if (diff < minDiff) { minDiff = diff; closestIdx = i; }
        }
        let nextReq = pending.splice(closestIdx, 1)[0];
        seq.push(nextReq); curr = nextReq;
    }
    return { sequence: seq, seekDistance: calculateSeek(seq) };
}

// SCAN and C-SCAN now take 'maxTrack' as a parameter
function runDiskSCAN(head, reqs, maxTrack) {
    let sorted = [...reqs].sort((a,b) => a-b);
    let left = sorted.filter(r => r < head), right = sorted.filter(r => r >= head);
    let seq = [head, ...right];
    if(left.length > 0) { seq.push(maxTrack); seq.push(...left.reverse()); }
    return { sequence: seq, seekDistance: calculateSeek(seq) };
}

function runDiskSCAN(head, reqs, maxTrack, direction) {
    let sorted = [...reqs].sort((a,b) => a-b);
    let left = sorted.filter(r => r < head);
    let right = sorted.filter(r => r >= head);
    let seq = [head];

    if (direction === 'up') {
        seq.push(...right);
        if (left.length > 0) {
            seq.push(maxTrack); // Hit the top boundary
            seq.push(...left.reverse()); // Go back down
        }
    } else {
        seq.push(...left.reverse());
        if (right.length > 0) {
            seq.push(0); // Hit the bottom boundary
            seq.push(...right); // Go back up
        }
    }
    return { sequence: seq, seekDistance: calculateSeek(seq) };
}

function runDiskCSCAN(head, reqs, maxTrack, direction) {
    let sorted = [...reqs].sort((a,b) => a-b);
    let left = sorted.filter(r => r < head);
    let right = sorted.filter(r => r >= head);
    let seq = [head];

    if (direction === 'up') {
        seq.push(...right);
        if (left.length > 0) {
            seq.push(maxTrack); // Jump to top boundary
            seq.push(0);        // Jump to bottom boundary
            seq.push(...left);  // Continue going up
        }
    } else {
        seq.push(...left.reverse());
        if (right.length > 0) {
            seq.push(0);         // Jump to bottom boundary
            seq.push(maxTrack);  // Jump to top boundary
            seq.push(...right.reverse()); // Continue going down
        }
    }
    return { sequence: seq, seekDistance: calculateSeek(seq) };
}

function runDiskLOOK(head, reqs, direction) {
    let sorted = [...reqs].sort((a,b) => a-b);
    let left = sorted.filter(r => r < head);
    let right = sorted.filter(r => r >= head);
    let seq = [head];
    
    if (direction === 'up') {
        seq.push(...right);
        seq.push(...left.reverse());
    } else {
        seq.push(...left.reverse());
        seq.push(...right);
    }
    return { sequence: seq, seekDistance: calculateSeek(seq) };
}

function runDiskCLOOK(head, reqs, direction) {
    let sorted = [...reqs].sort((a,b) => a-b);
    let left = sorted.filter(r => r < head);
    let right = sorted.filter(r => r >= head);
    let seq = [head];
    
    if (direction === 'up') {
        seq.push(...right);
        if(left.length > 0) seq.push(...left);
    } else {
        seq.push(...left.reverse());
        if(right.length > 0) seq.push(...right.reverse());
    }
    return { sequence: seq, seekDistance: calculateSeek(seq) };
}

function runDiskLOOK(head, reqs) {
    let sorted = [...reqs].sort((a,b) => a-b);
    let left = sorted.filter(r => r < head), right = sorted.filter(r => r >= head);
    let seq = [head, ...right, ...left.reverse()];
    return { sequence: seq, seekDistance: calculateSeek(seq) };
}

function runDiskCLOOK(head, reqs) {
    let sorted = [...reqs].sort((a,b) => a-b);
    let left = sorted.filter(r => r < head), right = sorted.filter(r => r >= head);
    let seq = [head, ...right];
    if(left.length > 0) seq.push(...left);
    return { sequence: seq, seekDistance: calculateSeek(seq) };
}