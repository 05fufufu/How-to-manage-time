import React, { useState } from 'react';
import { TASK_TYPES } from '../utils/scheduler';

function ScheduleBoard({ schedule, unscheduled, onPinTaskToTime }) {
    const SLOT_HEIGHT = 60;
    const [draggedTask, setDraggedTask] = useState(null);
    const [dragOverSlot, setDragOverSlot] = useState(null);

    // Helper to extract unique positioned tasks from slots
    const getPositionedTasks = () => {
        const tasks = [];
        const seenIds = new Set();

        schedule.forEach((slot, index) => {
            if (slot.task && !seenIds.has(slot.task.id)) {
                const isRegularTask = slot.task.chunkIndex !== undefined;
                const isFixedRoutineStart = slot.task.type === 'fixed' && slot.task.startTime === slot.time;

                if ((isRegularTask && slot.task.chunkIndex === 0) || isFixedRoutineStart) {
                    seenIds.add(slot.task.id);
                    tasks.push({
                        ...slot.task,
                        startTime: slot.time,
                        top: index * SLOT_HEIGHT,
                        height: (slot.task.duration / 30) * SLOT_HEIGHT
                    });
                }
            }
        });
        return tasks;
    };

    const positionedTasks = getPositionedTasks();

    // Drag handlers for tasks
    const handleDragStart = (e, task) => {
        if (task.type === TASK_TYPES.FIXED) {
            e.preventDefault();
            return;
        }
        setDraggedTask(task);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', task.id);
    };

    const handleDragEnd = () => {
        setDraggedTask(null);
        setDragOverSlot(null);
    };

    // Drop on time slot
    const handleSlotDragOver = (e, slotTime) => {
        e.preventDefault();
        if (draggedTask) {
            setDragOverSlot(slotTime);
        }
    };

    const handleSlotDragLeave = () => {
        setDragOverSlot(null);
    };

    const handleSlotDrop = (e, slotTime) => {
        e.preventDefault();
        if (draggedTask && onPinTaskToTime) {
            onPinTaskToTime(draggedTask.id, slotTime);
        }
        setDraggedTask(null);
        setDragOverSlot(null);
    };

    return (
        <div className="schedule-board glass-panel">
            <div className="board-header">
                <h2>今日日程</h2>
                <div className="stats">
                    <span>📅 {schedule.length > 0 ? `${schedule[0].time} - ${schedule[schedule.length - 1].time}` : 'Empty'}</span>
                    <span className="drag-hint">💡 拖拽任务到时间槽可锁定时间</span>
                </div>
            </div>

            <div className="timeline-container" style={{ position: 'relative', height: schedule.length * SLOT_HEIGHT }}>
                {/* Layer 1: Background Grid & Time Labels (Droppable) */}
                <div className="grid-layer">
                    {schedule.map((slot) => {
                        const isDropTarget = dragOverSlot === slot.time;
                        return (
                            <div
                                key={slot.id}
                                className={`time-slot-row ${isDropTarget ? 'drop-target' : ''}`}
                                style={{ height: SLOT_HEIGHT }}
                                onDragOver={(e) => handleSlotDragOver(e, slot.time)}
                                onDragLeave={handleSlotDragLeave}
                                onDrop={(e) => handleSlotDrop(e, slot.time)}
                            >
                                <span className="time-label">{slot.time}</span>
                                <div className="slot-line"></div>
                            </div>
                        );
                    })}
                </div>

                {/* Layer 2: Tasks */}
                <div className="tasks-layer">
                    {positionedTasks.map((task) => {
                        const isDragging = draggedTask && draggedTask.id === task.id;
                        const isFixed = task.type === TASK_TYPES.FIXED;
                        const isPinned = task.pinnedTime;

                        return (
                            <div
                                key={task.id}
                                className={`task-card-visual type-${task.type} status-${task.status} ${isDragging ? 'dragging' : ''} ${isPinned ? 'pinned' : ''}`}
                                style={{
                                    position: 'absolute',
                                    top: task.top,
                                    height: task.height - 4,
                                    left: 70,
                                    right: 10,
                                    cursor: isFixed ? 'not-allowed' : 'grab',
                                }}
                                draggable={!isFixed}
                                onDragStart={(e) => handleDragStart(e, task)}
                                onDragEnd={handleDragEnd}
                            >
                                <div className="task-content">
                                    <span className="task-time">
                                        {isPinned && '📌 '}{task.startTime}
                                    </span>
                                    <strong className="task-title">{task.name}</strong>
                                </div>
                                <div className="task-actions">
                                    {!isFixed && <span className="drag-handle">⋮⋮</span>}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {unscheduled.length > 0 && (
                <div className="unscheduled-area">
                    <h3>⚠️ 未安排的任务 (溢出/冲突)</h3>
                    <ul>
                        {unscheduled.map(t => (
                            <li key={t.id}>{t.name} ({t.duration}m) - Priority {t.priority}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

export default ScheduleBoard;
