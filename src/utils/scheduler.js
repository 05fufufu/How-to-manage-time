/**
 * Scheduler Logic
 */

export const TASK_TYPES = {
    FIXED: 'fixed',
    MUST_DO: 'must-do',
    NORMAL: 'normal',
};

export const TASK_STATUS = {
    PENDING: 'pending',
    DONE: 'done',
    DELAYED: 'delayed',
};

export const PRIORITY = {
    HIGH: 3,
    MEDIUM: 2,
    LOW: 1,
};

const DAY_START_HOUR = 8;
const DAY_END_HOUR = 22;
const SLOT_DURATION = 30;

export const generateTimeSlots = () => {
    const slots = [];
    let currentHour = DAY_START_HOUR;
    let currentMinute = 0;

    while (currentHour < DAY_END_HOUR || (currentHour === DAY_END_HOUR && currentMinute === 0)) {
        const timeString = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`;
        slots.push({
            time: timeString,
            id: timeString,
            task: null,
            isLocked: false,
        });

        currentMinute += SLOT_DURATION;
        if (currentMinute >= 60) {
            currentHour += 1;
            currentMinute = 0;
        }
    }
    return slots;
};

export const parseTime = (timeStr) => {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
};

export const getSlotIndex = (timeStr) => {
    const mins = parseTime(timeStr);
    const startMins = DAY_START_HOUR * 60;
    return Math.floor((mins - startMins) / SLOT_DURATION);
};

// Main Scheduler Function
export const calculateSchedule = (allTasks, fixedRoutines) => {
    let slots = generateTimeSlots();

    // 1. Place Fixed Routines
    fixedRoutines.forEach(routine => {
        const routineStart = parseTime(routine.startTime);
        const routineEnd = parseTime(routine.endTime);

        slots = slots.map(slot => {
            const slotTime = parseTime(slot.time);
            if (slotTime >= routineStart && slotTime < routineEnd) {
                return { ...slot, task: routine, isLocked: true };
            }
            return slot;
        });
    });

    // 2. Get pending tasks
    const pendingTasks = allTasks.filter(t => t.status !== TASK_STATUS.DONE);

    // Separate pinned and unpinned tasks
    // ALL tasks with pinnedTime are placed at their specified position
    // locked only determines if the slot is protected from displacement
    const pinnedTasks = pendingTasks.filter(t => t.pinnedTime);
    const unpinnedTasks = pendingTasks.filter(t => !t.pinnedTime);

    // Track which tasks have been placed
    const placedTaskIds = new Set();
    const failedPinnedTasks = [];

    // 3. Place PINNED tasks first at their specified positions
    pinnedTasks.forEach(task => {
        const slotsNeeded = Math.ceil(task.duration / SLOT_DURATION);
        const startIndex = getSlotIndex(task.pinnedTime);

        if (startIndex >= 0 && startIndex + slotsNeeded <= slots.length) {
            // Check if we can place (no fixed routines blocking)
            let canPlace = true;
            for (let j = 0; j < slotsNeeded; j++) {
                if (slots[startIndex + j].isLocked) {
                    canPlace = false;
                    break;
                }
            }

            if (canPlace) {
                // Collect displaced tasks that need rescheduling
                const displacedTaskIds = new Set();
                for (let j = 0; j < slotsNeeded; j++) {
                    const existingTask = slots[startIndex + j].task;
                    if (existingTask && !existingTask.locked && existingTask.type !== TASK_TYPES.FIXED && existingTask.id !== task.id) {
                        displacedTaskIds.add(existingTask.id);
                        slots[startIndex + j].task = null;
                    }
                }

                // Add displaced tasks to unpinned list for rescheduling (remove their pinnedTime)
                displacedTaskIds.forEach(displacedId => {
                    const displacedTask = unpinnedTasks.find(t => t.id === displacedId) ||
                        pinnedTasks.find(t => t.id === displacedId);
                    if (displacedTask && !failedPinnedTasks.some(t => t.id === displacedId)) {
                        failedPinnedTasks.push({ ...displacedTask, pinnedTime: null, locked: false });
                    }
                });

                // Place the pinned task
                for (let j = 0; j < slotsNeeded; j++) {
                    slots[startIndex + j].task = {
                        ...task,
                        isChunk: true,
                        chunkIndex: j
                    };
                    // Only mark as locked if task is locked
                    if (task.locked) {
                        slots[startIndex + j].isLocked = true;
                    }
                }
                placedTaskIds.add(task.id);
            } else {
                // Conflict with fixed/locked routine - add to failed list
                failedPinnedTasks.push({ ...task, pinnedTime: null });
            }
        } else {
            // Out of bounds - add to failed list
            failedPinnedTasks.push({ ...task, pinnedTime: null });
        }
    });

    // 4. Sort unpinned tasks by priority (include failed pinned tasks)
    const combinedUnpinned = [...unpinnedTasks.filter(t => !placedTaskIds.has(t.id)), ...failedPinnedTasks];

    const sortedUnpinned = combinedUnpinned.sort((a, b) => {
        if (a.type === TASK_TYPES.MUST_DO && b.type !== TASK_TYPES.MUST_DO) return -1;
        if (a.type !== TASK_TYPES.MUST_DO && b.type === TASK_TYPES.MUST_DO) return 1;
        if (b.priority !== a.priority) return b.priority - a.priority;
        return b.duration - a.duration;
    });

    // 5. Allocate unpinned tasks
    const unscheduled = [];

    sortedUnpinned.forEach(task => {
        if (placedTaskIds.has(task.id)) return;

        const slotsNeeded = Math.ceil(task.duration / SLOT_DURATION);
        let bestStartIndex = -1;

        for (let i = 0; i <= slots.length - slotsNeeded; i++) {
            let isAvailable = true;
            for (let j = 0; j < slotsNeeded; j++) {
                if (slots[i + j].task !== null) {
                    isAvailable = false;
                    break;
                }
            }

            if (isAvailable) {
                bestStartIndex = i;
                break;
            }
        }

        if (bestStartIndex !== -1) {
            for (let j = 0; j < slotsNeeded; j++) {
                slots[bestStartIndex + j].task = {
                    ...task,
                    isChunk: true,
                    chunkIndex: j
                };
            }
            placedTaskIds.add(task.id);
        } else {
            unscheduled.push(task);
        }
    });

    return { schedule: slots, unscheduled };
};
