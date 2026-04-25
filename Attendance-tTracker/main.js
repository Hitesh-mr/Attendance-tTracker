import './style.css';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, isSameDay, isSameMonth, addMonths, subMonths, startOfWeek, endOfWeek, isToday, isFuture } from 'date-fns';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Store State
let records = {};
let currentMonth = new Date();
let selectedDate = new Date();

// Load from Storage
const saved = localStorage.getItem('attendance_records');
if (saved) {
  try {
    records = JSON.parse(saved);
  } catch (e) {
    console.error('Failed to parse records', e);
  }
}

// Elements
const statPresent = document.getElementById('stat-present');
const statAbsent = document.getElementById('stat-absent');
const statLeave = document.getElementById('stat-leave');

const monthDisplay = document.getElementById('month-display');
const calendarGrid = document.getElementById('calendar-grid');

const selectedType = document.getElementById('selected-type');
const selectedDateDisplay = document.getElementById('selected-date-display');
const clearContainer = document.getElementById('clear-container');
const clearBtn = document.getElementById('clear-btn');
const futureDateMsg = document.getElementById('future-date-msg');
const actionsContainer = document.getElementById('actions-container');

const setPresentBtn = document.getElementById('set-present-btn');
const setAbsentBtn = document.getElementById('set-absent-btn');
const setLeaveBtn = document.getElementById('set-leave-btn');
const notesInput = document.getElementById('notes-input');

// Setup Action Buttons
document.getElementById('prev-month-btn').addEventListener('click', () => {
  currentMonth = subMonths(currentMonth, 1);
  render();
});

document.getElementById('today-btn').addEventListener('click', () => {
  const today = new Date();
  currentMonth = today;
  selectedDate = today;
  render();
});

document.getElementById('next-month-btn').addEventListener('click', () => {
  currentMonth = addMonths(currentMonth, 1);
  render();
});

function updateRecord(date, status, notes = '') {
  const dateStr = format(date, 'yyyy-MM-dd');
  if (status === 'none' && !notes) {
    delete records[dateStr];
  } else {
    records[dateStr] = { dateStr, status, notes };
  }
  saveToStorage();
  render();
}

function getRecord(date) {
  return records[format(date, 'yyyy-MM-dd')];
}

function saveToStorage() {
  localStorage.setItem('attendance_records', JSON.stringify(records));
}

clearBtn.addEventListener('click', () => {
  updateRecord(selectedDate, 'none', '');
  notesInput.value = '';
});

setPresentBtn.addEventListener('click', () => updateRecord(selectedDate, 'present', notesInput.value));
setAbsentBtn.addEventListener('click', () => updateRecord(selectedDate, 'absent', notesInput.value));
setLeaveBtn.addEventListener('click', () => updateRecord(selectedDate, 'leave', notesInput.value));
notesInput.addEventListener('input', (e) => {
  const record = getRecord(selectedDate);
  const status = record?.status && record.status !== 'none' ? record.status : 'none';
  // dont auto save notes immediately or do it, original app auto saved on input
  updateRecord(selectedDate, status, e.target.value);
});

document.getElementById('export-pdf-btn').addEventListener('click', () => {
  const doc = new jsPDF();
      
  doc.setFontSize(22);
  doc.setTextColor(30, 64, 175); 
  doc.text('EazyGrow', 14, 22);
  
  doc.setFontSize(16);
  doc.setTextColor(30, 30, 30);
  doc.text('Attendance Report', 14, 32);
  
  doc.setFontSize(11);
  doc.setTextColor(100, 100, 100);
  doc.text(`Employee: Prajapati Hitesh. k`, 14, 42);
  doc.text(`Generated on: ${format(new Date(), 'MMM dd, yyyy')}`, 14, 48);

  let present = 0, absent = 0, leave = 0;
  for (const key in records) {
    const s = records[key].status;
    if(s === 'present') present++;
    if(s === 'absent') absent++;
    if(s === 'leave') leave++;
  }

  doc.text(`Total Present: ${present} | Total Absent: ${absent} | Total Leaves: ${leave}`, 14, 58);

  const recs = Object.values(records)
    .sort((a, b) => new Date(a.dateStr).getTime() - new Date(b.dateStr).getTime());

  const tableData = recs.map(r => [
    format(new Date(r.dateStr), 'MMM dd, yyyy (EEE)'),
    r.status.toUpperCase(),
    r.notes || '-'
  ]);

  autoTable(doc, {
    startY: 65,
    head: [['Date', 'Status', 'Notes']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [79, 70, 229] },
    alternateRowStyles: { fillColor: [249, 250, 251] },
    styles: { fontSize: 10, cellPadding: 4 },
    didParseCell: function(data) {
      if (data.section === 'body' && data.column.index === 1) {
        if (data.cell.raw === 'PRESENT') {
          data.cell.styles.textColor = [16, 185, 129];
          data.cell.styles.fontStyle = 'bold';
        } else if (data.cell.raw === 'ABSENT') {
          data.cell.styles.textColor = [244, 63, 94];
          data.cell.styles.fontStyle = 'bold';
        } else if (data.cell.raw === 'LEAVE') {
          data.cell.styles.textColor = [245, 158, 11];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    }
  });

  doc.save('EazyGrow_Attendance_Report.pdf');
});

// Render logic
function render() {
  // Stats
  let present = 0, absent = 0, leave = 0;
  for (const key in records) {
    const s = records[key].status;
    if(s === 'present') present++;
    if(s === 'absent') absent++;
    if(s === 'leave') leave++;
  }
  statPresent.textContent = present;
  statAbsent.textContent = absent;
  statLeave.textContent = leave;

  // Calendar Header
  monthDisplay.textContent = format(currentMonth, 'MMMM yyyy');

  // Calendar Grid
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: startDate, end: endDate });

  calendarGrid.innerHTML = '';
  
  days.forEach(date => {
    const btn = document.createElement('button');
    const status = getRecord(date)?.status;
    const isSelected = isSameDay(date, selectedDate);
    const isCurrentMonth = isSameMonth(date, currentMonth);

    let classes = 'group flex items-center justify-center rounded-2xl transition-all duration-300 aspect-square text-sm sm:text-base cursor-pointer hover:scale-105 active:scale-95 relative border ';

    if (!isCurrentMonth) {
       classes += 'opacity-30 hover:opacity-80 ';
    }

    if (isSelected) {
      if (status === 'present') classes += 'bg-gradient-to-br from-emerald-400 to-emerald-600 text-white font-black border-transparent shadow-[0_0_20px_-3px_rgba(16,185,129,0.5)] scale-[1.08] z-20 ';
      else if (status === 'absent') classes += 'bg-gradient-to-br from-rose-400 to-rose-600 text-white font-black border-transparent shadow-[0_0_20px_-3px_rgba(244,63,94,0.5)] scale-[1.08] z-20 ';
      else if (status === 'leave') classes += 'bg-gradient-to-br from-amber-400 to-amber-600 text-white font-black border-transparent shadow-[0_0_20px_-3px_rgba(245,158,11,0.5)] scale-[1.08] z-20 ';
      else classes += 'bg-gradient-to-br from-indigo-500 to-indigo-700 text-white font-black border-transparent shadow-[0_0_25px_-5px_rgba(99,102,241,0.5)] scale-[1.08] z-20 ';
    } else {
      if (status === 'present') {
        classes += 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 font-bold shadow-lg shadow-emerald-500/5 hover:bg-emerald-500/20 hover:border-emerald-500/40 hover:shadow-emerald-500/20 ';
      } else if (status === 'absent') {
        classes += 'bg-rose-500/10 border-rose-500/20 text-rose-400 font-bold shadow-lg shadow-rose-500/5 hover:bg-rose-500/20 hover:border-rose-500/40 hover:shadow-rose-500/20 ';
      } else if (status === 'leave') {
        classes += 'bg-amber-500/10 border-amber-500/20 text-amber-400 font-bold shadow-lg shadow-amber-500/5 hover:bg-amber-500/20 hover:border-amber-500/40 hover:shadow-amber-500/20 ';
      } else {
        classes += 'bg-slate-800/30 border-slate-700/50 text-slate-300 font-semibold hover:bg-slate-700 hover:border-slate-600 hover:text-white ';
      }
    }

    btn.className = classes;
    btn.innerHTML = format(date, 'd');
    
    const today = isToday(date);
    if (today && status !== 'present' && status !== 'absent' && status !== 'leave') {
      const dot = document.createElement('div');
      dot.className = 'absolute bottom-1.5 sm:bottom-2.5 w-1.5 h-1.5 bg-indigo-400 rounded-full shadow-[0_0_8px_rgba(129,140,248,0.8)]';
      btn.appendChild(dot);
    }

    btn.addEventListener('click', () => {
      selectedDate = date;
      if (!isSameMonth(date, currentMonth)) {
        currentMonth = date;
      }
      render();
    });

    calendarGrid.appendChild(btn);
  });

  // Details Area
  selectedType.textContent = isToday(selectedDate) ? 'Today' : 'Selected Date';
  selectedDateDisplay.textContent = format(selectedDate, 'MMM d, yyyy');
  
  const rec = getRecord(selectedDate);
  const curStatus = rec?.status || 'none';
  
  if (curStatus === 'none') {
    clearContainer.classList.add('!translate-y-4', '!opacity-0');
  } else {
    clearContainer.classList.remove('!translate-y-4', '!opacity-0');
  }

  const isFut = isFuture(selectedDate) && !isToday(selectedDate);
  if (isFut) {
    futureDateMsg.classList.remove('hidden');
    futureDateMsg.classList.add('flex');
    actionsContainer.classList.add('hidden');
    actionsContainer.classList.remove('flex');
  } else {
    futureDateMsg.classList.add('hidden');
    futureDateMsg.classList.remove('flex');
    actionsContainer.classList.remove('hidden');
    actionsContainer.classList.add('flex');
  }

  // Update classes of status buttons
  const baseClasses = "relative flex-1 h-16 rounded-2xl border-2 font-bold flex items-center justify-center gap-2 transition-all duration-300 text-sm sm:text-base active:scale-95 overflow-hidden cursor-pointer";
  
  const updateBtn = (btn, type) => {
    btn.className = baseClasses + " " + (type === 'present' 
      ? (curStatus === 'present' ? 'ring-2 ring-emerald-400 bg-emerald-500/20 text-emerald-300 -translate-y-1 shadow-[0_8px_20px_-6px_rgba(16,185,129,0.4)] border-emerald-500/30' : 'border-emerald-500/30 bg-emerald-500/5 text-emerald-500/70 hover:bg-emerald-500/15 hover:text-emerald-400 hover:-translate-y-1 hover:shadow-[0_8px_20px_-6px_rgba(16,185,129,0.2)] hover:border-emerald-500/50')
      : type === 'absent'
      ? (curStatus === 'absent' ? 'ring-2 ring-rose-400 bg-rose-500/20 text-rose-300 -translate-y-1 shadow-[0_8px_20px_-6px_rgba(244,63,94,0.4)] border-rose-500/30' : 'border-rose-500/30 bg-rose-500/5 text-rose-500/70 hover:bg-rose-500/15 hover:text-rose-400 hover:-translate-y-1 hover:shadow-[0_8px_20px_-6px_rgba(244,63,94,0.2)] hover:border-rose-500/50')
      : (curStatus === 'leave' ? 'ring-2 ring-amber-400 bg-amber-500/20 text-amber-300 -translate-y-1 shadow-[0_8px_20px_-6px_rgba(245,158,11,0.4)] border-amber-500/30' : 'border-amber-500/30 bg-amber-500/5 text-amber-500/70 hover:bg-amber-500/15 hover:text-amber-400 hover:-translate-y-1 hover:shadow-[0_8px_20px_-6px_rgba(245,158,11,0.2)] hover:border-amber-500/50')
    );
  };
  
  updateBtn(setPresentBtn, 'present');
  updateBtn(setAbsentBtn, 'absent');
  updateBtn(setLeaveBtn, 'leave');

  // Input value only if focused so typing doesn't get interrupted? 
  // We can just set it if activeElement is not notesInput
  if (document.activeElement !== notesInput) {
    notesInput.value = rec?.notes || '';
  }
}

// Initial Render
render();
