import React, { useState } from 'react';
import './css/Statistics.css';

// Simple calendar grid for range selection (single or drag)
function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay();
}

function isSameDay(a, b) {
  return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function isInRange(day, from, to) {
  if (!from || !to) return false;
  const d = new Date(day);
  return d >= from && d <= to;
}

export default function CalendarRangeSelector({ value, onChange }) {
  const today = new Date();
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [dragStart, setDragStart] = useState(null);
  const [dragEnd, setDragEnd] = useState(null);

  const from = value.from ? new Date(value.from) : null;
  const to = value.to ? new Date(value.to) : null;

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth);

  const handleDayClick = (day) => {
    if (!dragStart) {
      setDragStart(day);
      setDragEnd(null);
      onChange({ from: day.toISOString().slice(0, 10), to: day.toISOString().slice(0, 10) });
    } else {
      // If already dragging, set range
      let start = dragStart;
      let end = day;
      if (start > end) [start, end] = [end, start];
      setDragEnd(end);
      onChange({ from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) });
      setDragStart(null);
    }
  };

  const handleDayMouseEnter = (day) => {
    if (dragStart) {
      setDragEnd(day);
    }
  };

  const renderDays = () => {
    const days = [];
    // Calculate the first day of the week (0=Sunday) for the 1st of the month
    const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
    const prevMonthYear = viewMonth === 0 ? viewYear - 1 : viewYear;
    const daysInPrevMonth = getDaysInMonth(prevMonthYear, prevMonth);
    // Days from previous month to fill first week
    for (let i = 0; i < firstDay; i++) {
      const dayNum = daysInPrevMonth - firstDay + i + 1;
      const dayDate = new Date(prevMonthYear, prevMonth, dayNum);
      days.push(
        <div
          key={"prev-" + dayNum}
          className="calendar-day empty"
        >
          {dayNum}
        </div>
      );
    }
    // Days in current month
    for (let d = 1; d <= daysInMonth; d++) {
      const dayDate = new Date(viewYear, viewMonth, d);
      const selected = isSameDay(dayDate, from) || isSameDay(dayDate, to);
      const inRange = from && to && isInRange(dayDate, from, to);
      days.push(
        <div
          key={"curr-" + d}
          className={`calendar-day${selected ? ' selected' : ''}${inRange ? ' in-range' : ''}`}
          onClick={() => handleDayClick(dayDate)}
          onMouseEnter={() => handleDayMouseEnter(dayDate)}
        >
          {d}
        </div>
      );
    }
    // Days from next month to fill the rest of the grid (42 cells total)
    const totalCells = 42;
    const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
    const nextMonthYear = viewMonth === 11 ? viewYear + 1 : viewYear;
    for (let i = days.length; i < totalCells; i++) {
      const dayNum = i - (firstDay + daysInMonth) + 1;
      const dayDate = new Date(nextMonthYear, nextMonth, dayNum);
      days.push(
        <div
          key={"next-" + dayNum}
          className="calendar-day empty"
        >
          {dayNum}
        </div>
      );
    }
    return days;
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };
  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  return (
    <div className="calendar-range-selector">
      <div className="calendar-header">
        <button className="calendar-nav" onClick={prevMonth}>&lt;</button>
        <span className="calendar-title">{new Date(viewYear, viewMonth).toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
        <button className="calendar-nav" onClick={nextMonth}>&gt;</button>
      </div>
      <div className="calendar-grid">
        {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => <div key={d} className="calendar-day-label">{d}</div>)}
        {renderDays()}
      </div>
    </div>
  );
}
