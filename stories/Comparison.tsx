import React, { useCallback, useState } from "react";
import "../dist/style.css";
import { ViewSwitcher } from "../example/src/components/view-switcher";
import {
  Gantt,
  OnChangeTasks,
  Task,
  TaskOrEmpty,
  ViewMode,
} from "../src";
import { initTasksUser, onAddTask, onEditTask } from "./helper";

export const Comparison: React.FC = props => {
  const [viewMode, setViewMode] = useState(ViewMode.Week);
  const [isChecked, setIsChecked] = useState(true);
  const [showWaves, setShowWaves] = useState(true);
  const testYear = 2027;

  const [tasks, setTasks] = useState<readonly TaskOrEmpty[]>(() => {
    const existingTasks = initTasksUser();
    const waves: Task[] = [
      {
        id: "wave-1",
        name: "Wave 1",
        type: "project",
        start: new Date(testYear, 0, 4),
        end: new Date(testYear, 2, 1),
        progress: 0,
        isDisabled: true,
        isRelationDisabled: true,
        segments: [
          {
            id: "wave-1-planning",
            start: new Date(testYear, 0, 4),
            end: new Date(testYear, 0, 11),
            color: "#FF0000",
            label: "Planning",
          },
          {
            id: "wave-1-preparation",
            start: new Date(testYear, 0, 11),
            end: new Date(testYear, 0, 25),
            color: "#FF9800",
            label: "FW Prep",
          },
          {
            id: "wave-1-fieldwork",
            start: new Date(testYear, 0, 25),
            end: new Date(testYear, 1, 15),
            color: "#FFEB3B",
            label: "Fieldwork",
          },
          {
            id: "wave-1-reporting",
            start: new Date(testYear, 1, 15),
            end: new Date(testYear, 1, 22),
            color: "#2196F3",
            label: "Reporting",
          },
          {
            id: "wave-1-closure",
            start: new Date(testYear, 1, 22),
            end: new Date(testYear, 2, 1),
            color: "#4CAF50",
            label: "Closure",
          },
        ],
      },
      {
        id: "wave-2",
        name: "Wave 2",
        type: "project",
        start: new Date(testYear, 1, 8),
        end: new Date(testYear, 3, 5),
        progress: 0,
        isDisabled: true,
        isRelationDisabled: true,
        segments: [
          {
            id: "wave-2-planning",
            start: new Date(testYear, 1, 8),
            end: new Date(testYear, 1, 15),
            color: "#FF0000",
            label: "Planning",
          },
          {
            id: "wave-2-preparation",
            start: new Date(testYear, 1, 15),
            end: new Date(testYear, 2, 1),
            color: "#FF9800",
            label: "FW Prep",
          },
          {
            id: "wave-2-fieldwork",
            start: new Date(testYear, 2, 1),
            end: new Date(testYear, 2, 22),
            color: "#FFEB3B",
            label: "Fieldwork",
          },
          {
            id: "wave-2-reporting",
            start: new Date(testYear, 2, 22),
            end: new Date(testYear, 2, 29),
            color: "#2196F3",
            label: "Reporting",
          },
          {
            id: "wave-2-closure",
            start: new Date(testYear, 2, 29),
            end: new Date(testYear, 3, 5),
            color: "#4CAF50",
            label: "Closure",
          },
        ],
      },
    ];

    const testTasks: TaskOrEmpty[] = [
      {
        id: "test-user",
        name: "Test Auditor",
        type: "user",
        hideChildren: false,
      },
      {
        id: "test-audit-1",
        name: "Test Audit 1",
        type: "task",
        parent: "test-user",
        start: new Date(testYear, 0, 25),
        end: new Date(testYear, 1, 12),
        progress: 0,
        isDisabled: false,
        isRelationDisabled: false,
      },
      {
        id: "test-audit-2",
        name: "Test Audit 2",
        type: "task",
        parent: "test-user",
        start: new Date(testYear, 1, 8),
        end: new Date(testYear, 1, 19),
        progress: 0,
        isDisabled: false,
        isRelationDisabled: false,
      },
      {
        id: "test-vacation",
        name: "Test Vacation",
        type: "vacation",
        parent: "test-user",
        start: new Date(testYear, 1, 1),
        end: new Date(testYear, 1, 5),
        progress: 0,
        isDisabled: true,
        isRelationDisabled: true,
      },
    ];

    return [...waves, ...testTasks, ...existingTasks];
  });
  const onChangeTasks = useCallback<OnChangeTasks>(
    (nextTasks, action) => {
      console.log("Gantt action:", action);
      console.log("Updated tasks:", nextTasks);

      const updateTasks = () => {
        setTasks(previousTasks =>
          showWaves
            ? nextTasks
            : [
              ...previousTasks.filter(
                task =>
                  task.id === "wave-1" ||
                  task.id === "wave-2"
              ),
              ...nextTasks,
            ]
        );
      };

      switch (action.type) {
        case "delete_relation":
          if (
            window.confirm(
              `Do you want to remove relation between ${action.payload.taskFrom.name} and ${action.payload.taskTo.name}?`
            )
          ) {
            updateTasks();
          }
          break;

        case "delete_task":
          if (window.confirm("Are you sure?")) {
            updateTasks();
          }
          break;

        default:
          updateTasks();
          break;
      }
    },
    [showWaves]
  );

  const handleDblClick = useCallback((task: Task) => {
    alert("On Double Click event Id:" + task.id);
  }, []);

  const handleClick = useCallback((task: TaskOrEmpty) => {
    console.log("On Click event Id:" + task.id);
  }, []);

  const visibleTasks = showWaves
    ? tasks
    : tasks.filter(
      task =>
        task.id !== "wave-1" &&
        task.id !== "wave-2"
    );

  return (
    <div>
      <div>
        <ViewSwitcher
          onViewModeChange={setViewMode}
          onViewListChange={setIsChecked}
          isChecked={isChecked}
        />

        <label>
          <input
            type="checkbox"
            checked={showWaves}
            onChange={event => setShowWaves(event.target.checked)}
          />
          Show Waves
        </label>
      </div>

      <Gantt
        {...props}
        enableTaskGrouping={true}
        comparisonLevels={1}
        onAddTask={onAddTask}
        onChangeTasks={onChangeTasks}
        onDoubleClick={handleDblClick}
        onEditTask={onEditTask}
        onClick={handleClick}
        tasks={visibleTasks}
        viewMode={viewMode}
        preStepsCount={0}
        distances={{
          minimumRowDisplayed: 10,
          rowHeight: 40,
          columnWidth: 250,
        }}
        canResizeColumns={true}
        fixedCalendar={{
          startDate: new Date(testYear, 0, 1),
          endDate: new Date(testYear, 11, 31),
        }}
      />
    </div>
  );
};