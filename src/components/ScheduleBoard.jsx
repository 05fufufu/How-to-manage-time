import React, { useState, useRef, useCallback } from 'react';
import { TASK_TYPES } from '../utils/scheduler';

function ScheduleBoard({ schedule, unscheduled, onPinTaskToTime, onToggleLock }) {
    const SLOT_HEIGHT = 60;
    const [draggedTask, setDraggedTask] = useState(null);
    const [dragOverSlot, setDragOverSlot] = useState(null);
    const [previewIndex, setPreviewIndex] = useState(null);
    const containerRef = useRef(null);

    // Helper to extract unique positioned tasks from slots
    const getPositionedTasks = useCallback(() => {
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
                        slotIndex: index,
                        top: index * SLOT_HEIGHT,
                        height: (slot.task.duration / 30) * SLOT_HEIGHT
                    });
                }
            }
        });
        return tasks;
    }, [schedule, SLOT_HEIGHT]);

    const positionedTasks = getPositionedTasks();

    // Calculate preview positions during drag
    const getPreviewPositions = useCallback(() => {
        if (!draggedTask || previewIndex === null) return positionedTasks;

        // Find dragged task info
        const draggedInfo = positionedTasks.find(t => t.id === draggedTask.id);
        if (!draggedInfo) return positionedTasks;

        // Create new order based on preview position
        const otherTasks = positionedTasks.filter(t => t.id !== draggedTask.id);

        // Separate locked and unlocked tasks
        const lockedTasks = otherTasks.filter(t => t.locked);
        const unlockedTasks = otherTasks.filter(t => !t.locked);

        // Calculate new positions - locked tasks stay in place
        let newPositions = [...positionedTasks];

        newPositions = newPositions.map(task => {
            if (task.id === draggedTask.id) {
                return { ...task, isPreview: true, previewTop: previewIndex * SLOT_HEIGHT };
            }
            if (task.locked) {
                return task; // Locked tasks don't move
            }

            // Unlocked tasks shift based on drag position
            const draggedSlots = Math.ceil(draggedInfo.duration / 30);
            const taskSlotIndex = task.slotIndex;

            if (previewIndex <= taskSlotIndex && taskSlotIndex < draggedInfo.slotIndex) {
                // Task needs to shift down
                return { ...task, shiftTop: task.top + draggedSlots * SLOT_HEIGHT, shifting: true };
            } else if (draggedInfo.slotIndex < taskSlotIndex && taskSlotIndex <= previewIndex) {
                // Task needs to shift up
                return { ...task, shiftTop: task.top - draggedSlots * SLOT_HEIGHT, shifting: true };
            }
            return task;
        });

        return newPositions;
    }, [draggedTask, previewIndex, positionedTasks]);

    const previewPositions = draggedTask ? getPreviewPositions() : positionedTasks;

    // Drag handlers for tasks
    const handleDragStart = (e, task) => {
        // Fixed routines cannot be dragged
        if (task.type === TASK_TYPES.FIXED) {
            e.preventDefault();
            return;
        }
        // Allow dragging locked tasks - they can be moved to new positions
        setDraggedTask(task);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', task.id);

        // Create custom drag image (ghost)
        const dragImage = e.target.cloneNode(true);
        dragImage.style.opacity = '0.7';
        dragImage.style.transform = 'rotate(2deg)';
        document.body.appendChild(dragImage);
        e.dataTransfer.setDragImage(dragImage, 0, 0);
        setTimeout(() => document.body.removeChild(dragImage), 0);
    };

    const handleDragEnd = () => {
        setDraggedTask(null);
        setDragOverSlot(null);
        setPreviewIndex(null);
    };

    // Drop on time slot
    const handleSlotDragOver = (e, slotTime, slotIndex) => {
        e.preventDefault();
        if (draggedTask) {
            setDragOverSlot(slotTime);
            setPreviewIndex(slotIndex);
        }
    };

    const handleSlotDragLeave = () => {
        // Don't clear immediately to avoid flicker
    };

    // Handle drop on task cards (calculate time based on drop position)
    const handleTaskDragOver = (e, task) => {
        e.preventDefault();
        e.stopPropagation();
        if (draggedTask && draggedTask.id !== task.id) {
            // Use task's start time slot
            setDragOverSlot(task.startTime);
            setPreviewIndex(task.slotIndex);
        }
    };

    const handleTaskDrop = (e, task) => {
        e.preventDefault();
        e.stopPropagation();
        if (draggedTask && draggedTask.id !== task.id && onPinTaskToTime) {
            // Drop at the start time of the target task
            onPinTaskToTime(draggedTask.id, task.startTime);
        }
        setDraggedTask(null);
        setDragOverSlot(null);
        setPreviewIndex(null);
    };

    const handleSlotDrop = (e, slotTime) => {
        e.preventDefault();
        if (draggedTask && onPinTaskToTime) {
            onPinTaskToTime(draggedTask.id, slotTime);
        }
        setDraggedTask(null);
        setDragOverSlot(null);
        setPreviewIndex(null);
    };

    // Toggle lock handler
    const handleLockClick = (e, task) => {
        e.stopPropagation();
        if (onToggleLock) {
            const isRoutine = task.type === TASK_TYPES.FIXED;
            onToggleLock(task.id, isRoutine);
        }
    };

    return (
        <div className="schedule-board glass-panel" ref={containerRef}>
            <div className="board-header">
                <h2>今日日程</h2>
                <div className="stats">
                    <span>📅 {schedule.length > 0 ? `${schedule[0].time} - ${schedule[schedule.length - 1].time}` : 'Empty'}</span>
                    <span className="drag-hint">💡 拖拽任务可调整顺序 | 🔒 锁定任务固定位置</span>
                </div>
            </div>

            <div className="timeline-container" style={{ position: 'relative', height: schedule.length * SLOT_HEIGHT }}>
                {/* Layer 1: Background Grid & Time Labels (Droppable) */}
                <div className="grid-layer">
                    {schedule.map((slot, index) => {
                        const isDropTarget = dragOverSlot === slot.time;
                        return (
                            <div
                                key={slot.id}
                                className={`time-slot-row ${isDropTarget ? 'drop-target' : ''}`}
                                style={{ height: SLOT_HEIGHT }}
                                onDragOver={(e) => handleSlotDragOver(e, slot.time, index)}
                                onDragLeave={handleSlotDragLeave}
                                onDrop={(e) => handleSlotDrop(e, slot.time)}
                            >
                                <span className="time-label">{slot.time}</span>
                                <div className="slot-line"></div>
                            </div>
                        );
                    })}
                </div>

                {/* Layer 2: Ghost Preview (during drag) */}
                {draggedTask && previewIndex !== null && (
                    <div
                        className="task-ghost"
                        style={{
                            position: 'absolute',
                            top: previewIndex * SLOT_HEIGHT,
                            height: (draggedTask.duration / 30) * SLOT_HEIGHT - 4,
                            left: 70,
                            right: 10,
                        }}
                    >
                        <div className="ghost-content">
                            <span className="task-title">{draggedTask.name}</span>
                        </div>
                    </div>
                )}

                {/* Layer 3: Tasks */}
                <div className="tasks-layer">
                    {previewPositions.map((task) => {
                        const isDragging = draggedTask && draggedTask.id === task.id;
                        const isLocked = task.locked;
                        const isPinned = task.pinnedTime;
                        const isShifting = task.shifting;

                        // Use shift position during drag, otherwise normal position
                        const displayTop = isShifting ? task.shiftTop : task.top;

                        return (
                            <div
                                key={task.id}
                                className={`task-card-visual type-${task.type} status-${task.status} ${isDragging ? 'dragging' : ''} ${isPinned ? 'pinned' : ''} ${isLocked ? 'locked' : ''} ${isShifting ? 'shifting' : ''}`}
                                style={{
                                    position: 'absolute',
                                    top: displayTop,
                                    height: task.height - 4,
                                    left: 70,
                                    right: 10,
                                    cursor: task.type === TASK_TYPES.FIXED ? 'not-allowed' : 'grab',
                                    opacity: isDragging ? 0.4 : 1,
                                }}
                                draggable={task.type !== TASK_TYPES.FIXED}
                                onDragStart={(e) => handleDragStart(e, task)}
                                onDragEnd={handleDragEnd}
                                onDragOver={(e) => handleTaskDragOver(e, task)}
                                onDrop={(e) => handleTaskDrop(e, task)}
                            >
                                <div className="task-content">
                                    <span className="task-time">
                                        {isPinned && '📌 '}{task.startTime}
                                    </span>
                                    <strong className="task-title">{task.name}</strong>
                                </div>
                                <div className="task-actions">
                                    <button
                                        className={`lock-btn ${isLocked ? 'locked' : ''}`}
                                        onClick={(e) => handleLockClick(e, task)}
                                        title={isLocked ? '点击解锁' : '点击锁定'}
                                    >
                                        {isLocked ? '🔒' : '🔓'}
                                    </button>
                                    {!isLocked && <span className="drag-handle">⋮⋮</span>}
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
