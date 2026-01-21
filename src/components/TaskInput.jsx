import React, { useState } from 'react';
import { TASK_TYPES, PRIORITY } from '../utils/scheduler';

function TaskInput({ onAddTask }) {
    const [name, setName] = useState('');
    const [duration, setDuration] = useState('30');
    const [priority, setPriority] = useState(PRIORITY.MEDIUM);
    const [type, setType] = useState(TASK_TYPES.NORMAL);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!name.trim()) return;

        onAddTask({
            id: Date.now().toString(),
            name,
            duration: parseInt(duration),
            priority: parseInt(priority),
            type,
            status: 'pending'
        });

        setName('');
        // Keep other defaults for easy entry
    };

    return (
        <div className="task-input-card glass-panel">
            <h2>添加新任务</h2>
            <form onSubmit={handleSubmit} className="input-form">
                <div className="form-group">
                    <label>任务名称</label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="例如: 写代码..."
                        autoFocus
                    />
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label>时长 (分钟)</label>
                        <select value={duration} onChange={(e) => setDuration(e.target.value)}>
                            <option value="15">15 min</option>
                            <option value="30">30 min</option>
                            <option value="45">45 min</option>
                            <option value="60">1 小时</option>
                            <option value="90">1.5 小时</option>
                            <option value="120">2 小时</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label>优先级</label>
                        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                            <option value={PRIORITY.HIGH}>🔥 高 (High)</option>
                            <option value={PRIORITY.MEDIUM}>🔹 中 (Medium)</option>
                            <option value={PRIORITY.LOW}>☕ 低 (Low)</option>
                        </select>
                    </div>
                </div>

                <div className="form-group checkbox-group">
                    <label className="toggle-label">
                        <input
                            type="checkbox"
                            checked={type === TASK_TYPES.MUST_DO}
                            onChange={(e) => setType(e.target.checked ? TASK_TYPES.MUST_DO : TASK_TYPES.NORMAL)}
                        />
                        <span className="toggle-text">这是今日必须完成的 (Must Do)</span>
                    </label>
                </div>

                <button type="submit" className="add-btn">
                    + 添加任务
                </button>
            </form>
        </div>
    );
}

export default TaskInput;
