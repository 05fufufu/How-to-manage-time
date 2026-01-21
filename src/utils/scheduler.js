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

    // Separate pinned and unpinned
    const pinnedTasks = pendingTasks.filter(t => t.pinnedTime);
    const unpinnedTasksOriginal = pendingTasks.filter(t => !t.pinnedTime);

    // Track which tasks have been placed
    const placedTaskIds = new Set();
    const failedPinnedTasks = [];

    // 3. Place PINNED tasks first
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
                // Clear any existing non-fixed tasks
                for (let j = 0; j < slotsNeeded; j++) {
                    if (slots[startIndex + j].task && slots[startIndex + j].task.type !== TASK_TYPES.FIXED) {
                        slots[startIndex + j].task = null;
                    }
                }

                // Place the pinned task
                for (let j = 0; j < slotsNeeded; j++) {
                    slots[startIndex + j].task = {
                        ...task,
                        isChunk: true,
                        chunkIndex: j
                    };
                }
                placedTaskIds.add(task.id);
            } else {
                // Conflict with fixed routine - add to failed list to be rescheduled
                failedPinnedTasks.push(task);
            }
        } else {
            // Out of bounds - add to failed list
            failedPinnedTasks.push(task);
        }
    });

    // 4. Sort unpinned tasks by priority (include failed pinned tasks)
    const combinedUnpinned = [...unpinnedTasksOriginal, ...failedPinnedTasks];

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
