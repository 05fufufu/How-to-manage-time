import React, { useState } from 'react';
import { TASK_TYPES } from '../utils/scheduler';

function RoutineSettings({ routines, onUpdateRoutines }) {
    const [isEditing, setIsEditing] = useState(false);
    const [newRoutine, setNewRoutine] = useState({
        name: '',
        startTime: '12:00',
        endTime: '13:00'
    });

    const handleAddRoutine = () => {
        if (!newRoutine.name.trim()) return;

        const startMins = parseTimeToMinutes(newRoutine.startTime);
        const endMins = parseTimeToMinutes(newRoutine.endTime);
        const duration = endMins - startMins;

        if (duration <= 0) {
            alert('结束时间必须晚于开始时间');
            return;
        }

        const routine = {
            id: `routine-${Date.now()}`,
            name: newRoutine.name,
            type: TASK_TYPES.FIXED,
            startTime: newRoutine.startTime,
            endTime: newRoutine.endTime,
            duration,
            status: 'pending'
        };

        onUpdateRoutines([...routines, routine]);
        setNewRoutine({ name: '', startTime: '12:00', endTime: '13:00' });
    };

    const handleRemoveRoutine = (id) => {
        onUpdateRoutines(routines.filter(r => r.id !== id));
    };

    const parseTimeToMinutes = (timeStr) => {
        const [h, m] = timeStr.split(':').map(Number);
        return h * 60 + m;
    };

    return (
        <div className="routine-settings glass-panel">
            <div className="routine-header" onClick={() => setIsEditing(!isEditing)}>
                <h3>⚙️ 每日固定安排</h3>
                <span className="toggle-icon">{isEditing ? '▲' : '▼'}</span>
            </div>

            {/* 当前已设置的固定时间列表 */}
            <div className="routine-list">
                {routines.map(routine => (
                    <div key={routine.id} className="routine-item">
                        <span className="routine-time">{routine.startTime}-{routine.endTime}</span>
                        <span className="routine-name">{routine.name}</span>
                        <button
                            className="remove-btn"
                            onClick={() => handleRemoveRoutine(routine.id)}
                            title="删除"
                        >
                            ✕
                        </button>
                    </div>
                ))}
            </div>

            {/* 展开编辑区 */}
            {isEditing && (
                <div className="routine-form">
                    <div className="form-group">
                        <label>活动名称</label>
                        <input
                            type="text"
                            value={newRoutine.name}
                            onChange={(e) => setNewRoutine({ ...newRoutine, name: e.target.value })}
                            placeholder="例如: 午睡、运动、晚餐..."
                        />
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>开始时间</label>
                            <input
                                type="time"
                                value={newRoutine.startTime}
                                onChange={(e) => setNewRoutine({ ...newRoutine, startTime: e.target.value })}
                            />
                        </div>
                        <div className="form-group">
                            <label>结束时间</label>
                            <input
                                type="time"
                                value={newRoutine.endTime}
                                onChange={(e) => setNewRoutine({ ...newRoutine, endTime: e.target.value })}
                            />
                        </div>
                    </div>

                    <button className="add-routine-btn" onClick={handleAddRoutine}>
                        + 添加固定安排
                    </button>
                </div>
            )}
        </div>
    );
}

export default RoutineSettings;
