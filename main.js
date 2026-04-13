// State
let activities = [];
let sortedActivities = [];
let currentStep = -1;
let algoSteps = []; // Will store states for visualization

// DOM Elements
const form = document.getElementById('activity-form');
const startTimeInput = document.getElementById('start-time');
const endTimeInput = document.getElementById('end-time');
const errorMsg = document.getElementById('form-error');
const tbody = document.getElementById('activities-body');
const calcBtn = document.getElementById('calculate-btn');
const clearBtn = document.getElementById('clear-btn');
const themeToggle = document.getElementById('theme-toggle');

// Visualization Elements
const vizSection = document.getElementById('visualization-section');
const algoStatus = document.getElementById('algo-status');
const ganttChart = document.getElementById('gantt-chart');
const ganttTimeline = document.getElementById('gantt-timeline');
const prevStepBtn = document.getElementById('prev-step');
const nextStepBtn = document.getElementById('next-step');
const stepCounter = document.getElementById('step-counter');

// Theme Management
const initTheme = () => {
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);
};

const toggleTheme = () => {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);
  updateThemeIcon(newTheme);
};

const updateThemeIcon = (theme) => {
  const sun = document.querySelector('.sun-icon');
  const moon = document.querySelector('.moon-icon');
  if (theme === 'dark') {
    sun.style.display = 'none';
    moon.style.display = 'block';
  } else {
    sun.style.display = 'block';
    moon.style.display = 'none';
  }
};

themeToggle.addEventListener('click', toggleTheme);
initTheme();

// Helpers
const getNextId = () => activities.length > 0 ? Math.max(...activities.map(a => a.id)) + 1 : 1;

// Render Table
const renderTable = () => {
  tbody.innerHTML = '';
  
  if (activities.length === 0) {
    calcBtn.disabled = true;
    vizSection.style.display = 'none';
    tbody.innerHTML = '<tr class="empty-row"><td colspan="4">No activities added yet.</td></tr>';
    return;
  }
  
  calcBtn.disabled = false;
  activities.forEach(act => {
    const tr = document.createElement('tr');
    tr.id = `row-${act.id}`;
    let badgeStr = `<span class="badge pending">Pending</span>`;
    if (act.status === 'selected') badgeStr = `<span class="badge selected">Selected</span>`;
    if (act.status === 'rejected') badgeStr = `<span class="badge rejected">Skipped</span>`;

    tr.innerHTML = `
      <td>A${act.id}</td>
      <td>${act.start}</td>
      <td>${act.end}</td>
      <td>${badgeStr}</td>
    `;
    tbody.appendChild(tr);
  });
};

// Form Submission
form.addEventListener('submit', (e) => {
  e.preventDefault();
  errorMsg.textContent = '';
  
  const start = parseInt(startTimeInput.value);
  const end = parseInt(endTimeInput.value);

  if (isNaN(start) || isNaN(end)) {
    errorMsg.textContent = 'Please enter valid numbers.';
    return;
  }

  if (start >= end) {
    errorMsg.textContent = 'Start time must be less than End time.';
    return;
  }

  // Hide viz section if user adds new data after calculation
  vizSection.style.display = 'none';
  
  activities.push({
    id: getNextId(),
    start,
    end,
    status: 'pending' // pending, selected, rejected
  });

  startTimeInput.value = '';
  endTimeInput.value = '';
  startTimeInput.focus();
  
  // reset all statuses if modified
  activities.forEach(a => a.status = 'pending');
  renderTable();
});

// Clear Data
clearBtn.addEventListener('click', () => {
  activities = [];
  renderTable();
  vizSection.style.display = 'none';
});

// Greedy Algorithm 
const simulateGreedyAlgorithm = () => {
  algoSteps = [];
  
  // 1. Sort by end time
  sortedActivities = [...activities].sort((a, b) => a.end - b.end);
  
  // Step 0: Initial sorted state
  algoSteps.push({
    state: JSON.parse(JSON.stringify(sortedActivities)),
    message: 'Phase 1: Sort activities by End Time (Ascending)',
    highlightIndex: -1
  });

  if (sortedActivities.length === 0) return;

  // 2. Select first activity
  let selectedIndices = [0];
  let lastEndTime = sortedActivities[0].end;
  sortedActivities[0].status = 'selected';
  
  algoSteps.push({
    state: JSON.parse(JSON.stringify(sortedActivities)),
    message: 'Phase 2: Always select the first activity after sorting',
    highlightIndex: 0
  });

  // 3. Iterate through rest
  for (let i = 1; i < sortedActivities.length; i++) {
    if (sortedActivities[i].start >= lastEndTime) {
      // Picked
      sortedActivities[i].status = 'selected';
      lastEndTime = sortedActivities[i].end;
      selectedIndices.push(i);
      algoSteps.push({
        state: JSON.parse(JSON.stringify(sortedActivities)),
        message: `Check A${sortedActivities[i].id}: Start (${sortedActivities[i].start}) >= Last End (${sortedActivities[i - 1].end > lastEndTime ? lastEndTime : sortedActivities[selectedIndices[selectedIndices.length - 2]].end}). Non-overlapping! Select it.`,
        highlightIndex: i
      });
    } else {
      // Skipped
      sortedActivities[i].status = 'rejected';
      algoSteps.push({
        state: JSON.parse(JSON.stringify(sortedActivities)),
        message: `Check A${sortedActivities[i].id}: Start (${sortedActivities[i].start}) < Last End (${lastEndTime}). Overlaps! Skip it.`,
        highlightIndex: i
      });
    }
  }

  // Final Step
  algoSteps.push({
    state: JSON.parse(JSON.stringify(sortedActivities)),
    message: `Finished! Selected ${selectedIndices.length} maximum non-overlapping activities.`,
    highlightIndex: -1
  });
};

const renderGanttTimeline = (minTime, maxTime) => {
  ganttTimeline.innerHTML = '';
  const range = maxTime - minTime;
  
  // Create ticks
  for (let i = minTime; i <= maxTime; i++) {
    const mark = document.createElement('div');
    mark.className = 'timeline-mark';
    mark.textContent = i;
    
    // Position percentage
    let percentage = 0;
    if (range > 0) {
      percentage = ((i - minTime) / range) * 100;
    }
    mark.style.left = `${percentage}%`;
    ganttTimeline.appendChild(mark);
  }
};

const renderStep = (stepIndex) => {
  const stepData = algoSteps[stepIndex];
  if (!stepData) return;

  // Update Status
  algoStatus.textContent = stepData.message;
  stepCounter.textContent = `Step ${stepIndex + 1} / ${algoSteps.length}`;
  
  // Enable disable buttons
  prevStepBtn.disabled = stepIndex === 0;
  nextStepBtn.disabled = stepIndex === algoSteps.length - 1;

  // Calculate timeline min/max
  const allStarts = stepData.state.map(a => a.start);
  const allEnds = stepData.state.map(a => a.end);
  const minTime = Math.min(...allStarts, 0);
  const maxTime = Math.max(...allEnds, 10);
  const range = maxTime - minTime;

  renderGanttTimeline(minTime, maxTime);

  // Render Table
  tbody.innerHTML = '';
  ganttChart.innerHTML = '';

  stepData.state.forEach((act, idx) => {
    // 1. Table
    const tr = document.createElement('tr');
    if (idx === stepData.highlightIndex) {
      tr.className = 'highlight-row animate-fade';
      tr.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    
    let badgeStr = `<span class="badge pending">Pending</span>`;
    if (act.status === 'selected') badgeStr = `<span class="badge selected">Selected</span>`;
    if (act.status === 'rejected') badgeStr = `<span class="badge rejected">Skipped</span>`;

    tr.innerHTML = `
      <td>A${act.id}</td>
      <td>${act.start}</td>
      <td>${act.end}</td>
      <td>${badgeStr}</td>
    `;
    tbody.appendChild(tr);

    // 2. Gantt calculation
    const barRow = document.createElement('div');
    barRow.className = 'gantt-bar-row';
    
    const bar = document.createElement('div');
    bar.className = `gantt-bar ${act.status}`;
    
    const leftPerc = range === 0 ? 0 : ((act.start - minTime) / range) * 100;
    const widthPerc = range === 0 ? 100 : ((act.end - act.start) / range) * 100;
    
    bar.style.left = `${leftPerc}%`;
    bar.style.width = `${widthPerc}%`;
    bar.innerHTML = `A${act.id}`;
    
    if (idx === stepData.highlightIndex) {
      bar.style.boxShadow = '0 0 0 4px var(--primary)';
      bar.style.zIndex = '10';
    }

    barRow.appendChild(bar);
    ganttChart.appendChild(barRow);
  });
};

calcBtn.addEventListener('click', () => {
  if (activities.length === 0) return;
  simulateGreedyAlgorithm();
  currentStep = 0;
  
  vizSection.style.display = 'block';
  vizSection.classList.add('animate-fade');
  renderStep(currentStep);
});

prevStepBtn.addEventListener('click', () => {
  if (currentStep > 0) {
    currentStep--;
    renderStep(currentStep);
  }
});

nextStepBtn.addEventListener('click', () => {
  if (currentStep < algoSteps.length - 1) {
    currentStep++;
    renderStep(currentStep);
  }
});
