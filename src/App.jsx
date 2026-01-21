import React, { useState, useEffect } from 'react';
import TaskInput from './components/TaskInput';
import ScheduleBoard from './components/ScheduleBoard';
import RoutineSettings from './components/RoutineSettings';
import { calculateSchedule, TASK_TYPES } from './utils/scheduler';
import './styles/app.css';

const DEFAULT_FIXED_ROUTINES = [
    { id: 'lunch', name: '🍱午餐时刻', type: TASK_TYPES.FIXED, startTime: '12:00', endTime: '13:00', duration: 60, status: 'pending' },
    { id: 'dinner', name: '🍲晚餐', type: TASK_TYPES.FIXED, startTime: '18:00', endTime: '19:00', duration: 60, status: 'pending' }
];

function App() {
    const [tasks, setTasks] = useState([]);
    const [fixedRoutines, setFixedRoutines] = useState(DEFAULT_FIXED_ROUTINES);
    const [scheduleData, setScheduleData] = useState({ schedule: [], unscheduled: [] });

    // Recalculate whenever tasks or routines change
    useEffect(() => {
        const result = calculateSchedule(tasks, fixedRoutines);
        setScheduleData(result);
    }, [tasks, fixedRoutines]);

    const handleAddTask = (newTask) => {
        setTasks(prev => [...prev, newTask]);
    };

    // Pin a task to a specific time slot (user dragged task to that time)
    const handlePinTaskToTime = (taskId, time) => {
        setTasks(prev => prev.map(task => {
            if (task.id === taskId) {
                return { ...task, pinnedTime: time };
            }
            // Clear pinnedTime from other tasks that conflict (same time)
            return task;
        }));
    };

    // Unpin a task (double-click to release)
    const handleUnpinTask = (taskId) => {
        setTasks(prev => prev.map(task => {
            if (task.id === taskId) {
                return { ...task, pinnedTime: null };
            }
            return task;
        }));
    };

    return (
        <div className="app-container">
            <header className="main-header">
                <h1>⏳ 智能日程生成器</h1>
                <p>让每一分钟都井井有条</p>
            </header>

            <main className="main-content">
                <aside className="sidebar">
                    <TaskInput onAddTask={handleAddTask} />

                    <RoutineSettings
                        routines={fixedRoutines}
                        onUpdateRoutines={setFixedRoutines}
                    />

                    <div className="info-panel glass-panel">
                        <h3>📊 今日概览</h3>
                        <p>已安排任务: {tasks.length}</p>
                        <p>固定惯例: {fixedRoutines.length}</p>
                    </div>
                </aside>

                <section className="schedule-view">
                    <ScheduleBoard
                        schedule={scheduleData.schedule}
                        unscheduled={scheduleData.unscheduled}
                        onPinTaskToTime={handlePinTaskToTime}
                        onUnpinTask={handleUnpinTask}
                    />
                </section>
            </main>
        </div>
    );
}

export default App;
