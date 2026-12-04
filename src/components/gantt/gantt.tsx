import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import addDays from "date-fns/addDays";
import enDateLocale from "date-fns/locale/en-US";

import { collectVisibleTasks } from "../../helpers/collect-visible-tasks";
import { ganttDateRange } from "../../helpers/date-helper";
import { getChildOutOfParentWarnings } from "../../helpers/get-child-out-of-parent-warnings";
import { getChildsAndRoots } from "../../helpers/get-childs-and-roots";
import { getCriticalPath } from "../../helpers/get-critical-path";
import { getDependencyMapAndWarnings } from "../../helpers/get-dependency-map-and-warnings";
import {
  countTaskCoordinatesWithGrouping,
  countTaskCoordinates as defaultCountTaskCoordinates,
  getMapTaskToCoordinates,
  getMapTaskToCoordinatesWithGrouping
} from "../../helpers/get-map-task-to-coordinates";
import { getMapTaskToGlobalIndex } from "../../helpers/get-map-task-to-global-index";
import { getMapTaskToNestedIndex } from "../../helpers/get-map-task-to-nested-index";
import { getMapTaskToRowIndex } from "../../helpers/get-map-task-to-row-index";
import { getTaskCoordinates as getTaskCoordinatesDefault } from "../../helpers/get-task-coordinates";
import { getTaskToHasDependencyWarningMap } from "../../helpers/get-task-to-has-dependency-warning-map";
import { getTasksMap } from "../../helpers/get-tasks-map";
import { sortTasks } from "../../helpers/sort-tasks";
import {
  BarMoveAction,
  ChangeAction,
  CheckTaskIdExistsAtLevel,
  ColorStyles,
  ContextMenuOptionType,
  DateExtremity,
  DateFormats,
  DateSetup,
  Dependency,
  Distances,
  FixPosition,
  GanttDateRoundingTimeUnit,
  GanttProps,
  OnDateChange,
  OnDateChangeSuggestionType,
  OnRelationChange,
  Task,
  TaskOrEmpty,
  ViewMode
} from "../../types/public-types";
import { CalendarProps } from "../calendar/calendar";
import { GridProps } from "../grid/grid";
import { StandardTooltipContent, Tooltip } from "../other/tooltip";
import { TaskList, TaskListProps } from "../task-list/task-list";
import { TaskListHeaderDefault } from "../task-list/task-list-header";
import { TaskListTableDefault } from "../task-list/task-list-table";
import { TaskGantt } from "./task-gantt";
import { TaskGanttContentProps } from "./task-gantt-content";

import { getChangeTaskMetadata } from "../../helpers/get-change-task-metadata";
import { useTaskTooltip } from "../../helpers/use-task-tooltip";
import { useCreateRelation } from "./use-create-relation";
import { useTaskDrag } from "./use-task-drag";

import { useOptimizedList } from "../../helpers/use-optimized-list";
import { useHorizontalScrollbars } from "./use-horizontal-scrollbars";
import { useVerticalScrollbars } from "./use-vertical-scrollbars";

import { taskXCoordinate } from "../../helpers/bar-helper";
import { getDateByOffset } from "../../helpers/get-date-by-offset";
import { getDatesDiff } from "../../helpers/get-dates-diff";
import { defaultCheckIsHoliday } from "./default-check-is-holiday";
import { defaultRoundDate } from "./default-round-date";
import { useGetTaskCurrentState } from "./use-get-task-current-state";
import { useSelection } from "./use-selection";

import { ContextMenu } from "../context-menu";
import { defaultGetCopiedTaskId } from "./default-get-copied-task-id";
import { useContextMenu } from "./use-context-menu";
import { useHandleAction } from "./use-handle-action";

import { copyOption } from "../../context-menu-options/copy";
import { cutOption } from "../../context-menu-options/cut";
import { deleteOption } from "../../context-menu-options/delete";
import { pasteOption } from "../../context-menu-options/paste";
import { copyTasks } from "../../helpers/copy-tasks";

import { useHolidays } from "./use-holidays";

import { getMapTaskToRowIndexWithGrouping } from "../../helpers/get-map-task-to-row-index-with-grouping";
import { useGroupedVirtualization } from "../../helpers/use-grouped-optimized-list";
import styles from "./gantt.module.css";

const defaultColors: ColorStyles = {
  arrowColor: "grey",
  arrowCriticalColor: "#ff0000",
  arrowWarningColor: "#ffbc00",
  barLabelColor: "#000",
  barLabelWhenOutsideColor: "#555",
  barProgressColor: "#a3a3ff",
  barProgressCriticalColor: "#ff1919",
  barProgressSelectedColor: "#8282f5",
  barProgressSelectedCriticalColor: "#ff0000",
  barBackgroundColor: "#b8c2cc",
  barBackgroundCriticalColor: "#ff6363",
  barBackgroundSelectedColor: "#aeb8c2",
  barBackgroundSelectedCriticalColor: "#ff8e8e",
  groupProgressColor: "#2dbb2e",
  groupProgressCriticalColor: "#2dbb2e",
  groupProgressSelectedColor: "#28a329",
  groupProgressSelectedCriticalColor: "#28a329",
  groupBackgroundColor: "#006bc1",
  groupBackgroundCriticalColor: "#006bc1",
  groupBackgroundSelectedColor: "#407fbf",
  groupBackgroundSelectedCriticalColor: "#407fbf",
  projectProgressColor: "#7db59a",
  projectProgressCriticalColor: "#7db59a",
  projectProgressSelectedColor: "#59a985",
  projectProgressSelectedCriticalColor: "#59a985",
  projectBackgroundColor: "#fac465",
  projectBackgroundCriticalColor: "#fac465",
  projectBackgroundSelectedColor: "#f7bb53",
  projectBackgroundSelectedCriticalColor: "#f7bb53",
  milestoneBackgroundColor: "#f1c453",
  milestoneBackgroundCriticalColor: "#ff8e8e",
  milestoneBackgroundSelectedColor: "#f29e4c",
  milestoneBackgroundSelectedCriticalColor: "#ff0000",
  evenTaskBackgroundColor: "#f5f5f5",
  oddTaskBackgroundColor: "#fff",
  holidayBackgroundColor: "rgba(233, 233, 233, 0.3)",
  selectedTaskBackgroundColor: "rgba(252, 248, 227, 0.5)",
  taskDragColor: "#7474ff",
  todayColor: "rgba(252, 248, 227, 0.5)",
  dividerColor: "rgba(22, 16, 14, 0.27)", //new color
  contextMenuBoxShadow: "rgb(0 0 0 / 25%) 1px 1px 5px 1px",
  contextMenuBgColor: "#fff",
  contextMenuTextColor: "inherit"
};

const defaultDateFormats: DateFormats = {
  dateColumnFormat: "E, d MMMM yyyy",
  dayBottomHeaderFormat: "E, d",
  dayTopHeaderFormat: "E, d",
  hourBottomHeaderFormat: "HH",
  monthBottomHeaderFormat: "LLL",
  monthTopHeaderFormat: "LLLL"
};

const defaultDistances: Distances = {
  actionColumnWidth: 40,
  ganttHeight: 0,
  arrowIndent: 20,
  taskHeight: 24,
  barCornerRadius: 3,
  barFill: 60,
  columnWidth: 60,
  contextMenuIconWidth: 20,
  contextMenuOptionHeight: 25,
  contextMenuSidePadding: 10,
  dateCellWidth: 220,
  dependenciesCellWidth: 120,
  dependencyFixHeight: 20,
  dependencyFixIndent: 50,
  dependencyFixWidth: 20,
  expandIconWidth: 20,
  handleWidth: 8,
  headerHeight: 50,
  minimumRowDisplayed: 4,
  nestedTaskNameOffset: 20,
  relationCircleOffset: 10,
  relationCircleRadius: 5,
  rowHeight: 50,
  taskWarningOffset: 35,
  titleCellWidth: 220
};

const MINIMUM_DISPLAYED_TIME_UNIT = 30;

export const Gantt: React.FC<GanttProps> = ({
  TaskListHeader = TaskListHeaderDefault,
  TaskListTable = TaskListTableDefault,
  TooltipContent = StandardTooltipContent,
  ContextualPalette,
  TaskDependencyContextualPalette,
  authorizedRelations = [
    "startToStart",
    "startToEnd",
    "endToStart",
    "endToEnd"
  ],
  enableTaskGrouping = false,
  canMoveTasks = true,
  canResizeColumns = true,
  checkIsHoliday: checkIsHolidayProp = defaultCheckIsHoliday,
  colors = defaultColors,
  columns: columnsProp = undefined,
  comparisonLevels = 1,
  contextMenuOptions: contextMenuOptionsProp = undefined,
  dateFormats: dateFormatsProp = undefined,
  dateLocale = enDateLocale,
  distances: distancesProp = undefined,
  enableTableListContextMenu = false,
  fixEndPosition: fixEndPositionProp = undefined,
  fixStartPosition: fixStartPositionProp = undefined,
  fontFamily = "Arial, Roboto, Oxygen, Ubuntu, Cantarell, Fira Sans, Droid Sans, Helvetica Neue",
  fontSize = "14px",
  fixedCalendar = undefined,
  getCopiedTaskId = defaultGetCopiedTaskId,
  icons = undefined,
  isDeleteDependencyOnDoubleClick = true,
  isMoveChildsWithParent = true,
  isUpdateDisabledParentsOnChange = true,
  isShowChildOutOfParentWarnings = false,
  isShowCriticalPath = false,
  isShowDependencyWarnings = false,
  isShowTaskNumbers = true,
  isUnknownDates = false,
  isAdjustToWorkingDates = true,
  onAddTask = undefined,
  onAddTaskClick = undefined,
  onArrowDoubleClick: onArrowDoubleClickProp = undefined,
  onChangeExpandState = undefined,
  onChangeTasks = undefined,
  onClick = undefined,
  onDateChange: onDateChangeProp = undefined,
  onDelete = undefined,
  onDoubleClick = undefined,
  onEditTask = undefined,
  onEditTaskClick = undefined,
  onFixDependencyPosition: onFixDependencyPositionProp = undefined,
  onMoveTaskBefore = undefined,
  onMoveTaskAfter = undefined,
  onMoveTaskInside = undefined,
  onProgressChange: onProgressChangeProp = undefined,
  onRelationChange: onRelationChangeProp = undefined,
  onResizeColumn = undefined,
  onWheel,
  preStepsCount = 1,
  renderBottomHeader = undefined,
  renderTopHeader = undefined,
  roundDate: roundDateProp = defaultRoundDate,
  dateMoveStep = { value: 1, timeUnit: GanttDateRoundingTimeUnit.DAY },
  rtl = false,
  tasks,
  timeStep = 300000,
  viewDate,
  viewMode = ViewMode.Day
}) => {
  const ganttSVGRef = useRef<SVGSVGElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const taskListRef = useRef<HTMLDivElement>(null);


  const { contextMenu, handleCloseContextMenu, handleOpenContextMenu } =
    useContextMenu(wrapperRef);

  const [
    ganttTaskContentRef,
    taskListContentRef,
    setScrollYProgrammatically,
    onScrollVertically
  ] = useVerticalScrollbars();

  const [
    ganttTaskRootRef,
    scrollX,
    setScrollXProgrammatically,
    onVerticalScrollbarScrollX,
    scrollToLeftStep,
    scrollToRightStep
  ] = useHorizontalScrollbars();

  const roundDate = useCallback(
    (date: Date, action: BarMoveAction, dateExtremity: DateExtremity) =>
      roundDateProp(date, viewMode, dateExtremity, action),
    [roundDateProp, viewMode]
  );

  const [currentViewDate, setCurrentViewDate] = useState<Date | undefined>(
    undefined
  );

  const [sortedTasks, setSortedTasks] = useState<TaskOrEmpty[]>(() =>
    [...tasks].sort(sortTasks)
  );

  useEffect(() => {
    setSortedTasks([...tasks].sort(sortTasks));
  }, [tasks]);

  const [childTasksMap, rootTasksMap] = useMemo(
    () => getChildsAndRoots(sortedTasks, null),
    [sortedTasks]
  );

  const [visibleTasks, visibleTasksMirror] = useMemo(
    () => collectVisibleTasks(childTasksMap, rootTasksMap, enableTaskGrouping),
    [childTasksMap, rootTasksMap, enableTaskGrouping]
  );

  const tasksMap = useMemo(() => getTasksMap(tasks), [tasks]);

  const checkTaskIdExists = useCallback<CheckTaskIdExistsAtLevel>(
    (newId, comparisonLevel = 1) => {
      const tasksAtLevelMap = tasksMap.get(comparisonLevel);

      if (!tasksAtLevelMap) {
        return false;
      }

      return tasksAtLevelMap.has(newId);
    },
    [tasksMap]
  );

  const makeCopies = useCallback(
    (tasksForCopy: readonly TaskOrEmpty[]) =>
      copyTasks(tasksForCopy, getCopiedTaskId, checkTaskIdExists),
    [checkTaskIdExists, getCopiedTaskId]
  );

  const mapTaskToGlobalIndex = useMemo(
    () => getMapTaskToGlobalIndex(tasks),
    [tasks]
  );

  const getTaskGlobalIndexByRef = useCallback(
    (task: Task) => {
      const { id, comparisonLevel = 1 } = task;

      const indexesByLevel = mapTaskToGlobalIndex.get(comparisonLevel);

      if (!indexesByLevel) {
        return -1;
      }

      const res = indexesByLevel.get(id);

      if (typeof res === "number") {
        return res;
      }

      return -1;
    },
    [mapTaskToGlobalIndex]
  );

  const mapTaskToNestedIndex = useMemo(
    () => getMapTaskToNestedIndex(childTasksMap, rootTasksMap),
    [childTasksMap, rootTasksMap]
  );

  const childOutOfParentWarnings = useMemo(() => {
    if (!isShowChildOutOfParentWarnings) {
      return null;
    }

    return getChildOutOfParentWarnings(tasks, childTasksMap);
  }, [tasks, childTasksMap, isShowChildOutOfParentWarnings]);

  const [startDate, minTaskDate, datesLength] = useMemo(
    () => ganttDateRange(visibleTasks, viewMode, preStepsCount, fixedCalendar),
    [visibleTasks, viewMode, preStepsCount, fixedCalendar]
  );

  const availableTimelineWidth = ganttTaskRootRef.current?.clientWidth || 0;

  const distances = useMemo<Distances>(
    () => {
      const baseDistances = {
        ...defaultDistances,
        ...distancesProp
      };

      if (!fixedCalendar || datesLength <= 0 || availableTimelineWidth <= 0) {
        return baseDistances;
      }

      const effectiveColumnWidth = Math.max(
        baseDistances.columnWidth,
        availableTimelineWidth / datesLength
      );

      if (effectiveColumnWidth === baseDistances.columnWidth) {
        return baseDistances;
      }

      return {
        ...baseDistances,
        columnWidth: effectiveColumnWidth
      };
    },
    [distancesProp, fixedCalendar, datesLength, availableTimelineWidth]
  );

  const fullRowHeight = useMemo(
    () => distances.rowHeight * comparisonLevels,
    [distances, comparisonLevels]
  );

  const colorStyles = useMemo<ColorStyles>(
    () => ({
      ...defaultColors,
      ...colors
    }),
    [colors]
  );

  const taskHeight = useMemo(
    () => (distances.rowHeight * distances.barFill) / 100,
    [distances]
  );

  const taskYOffset = useMemo(
    () => (distances.rowHeight - taskHeight) / 2,
    [distances, taskHeight]
  );

  const taskHalfHeight = useMemo(
    () => Math.round(taskHeight / 2),
    [taskHeight]
  );

  const [taskToRowIndexMap, rowIndexToTaskMap, mapGlobalRowIndexToTask, rowIndexToTasksMap] =
    useMemo(
      () => enableTaskGrouping
        ? getMapTaskToRowIndexWithGrouping(visibleTasks, comparisonLevels, true)
        : getMapTaskToRowIndex(visibleTasks, comparisonLevels),
      [visibleTasks, comparisonLevels, enableTaskGrouping]
    );

  const maxLevelLength = useMemo(() => {
    let maxLength = 0;
    const countByLevel: Record<string, number> = {};

    visibleTasks.forEach(({ comparisonLevel = 1 }) => {
      if (!countByLevel[comparisonLevel]) {
        countByLevel[comparisonLevel] = 0;
      }

      ++countByLevel[comparisonLevel];

      if (
        comparisonLevel <= comparisonLevels &&
        maxLength < countByLevel[comparisonLevel]
      ) {
        maxLength = countByLevel[comparisonLevel];
      }
    });

    return maxLength;
  }, [visibleTasks, comparisonLevels]);

  const ganttFullHeight = useMemo(() => {
    if (!enableTaskGrouping) {
      return maxLevelLength * fullRowHeight;
    }

    let totalRows = 0;

    for (const comparisonMap of rowIndexToTasksMap.values()) {
      totalRows += comparisonMap.size;
    }

    return totalRows * fullRowHeight;
  }, [enableTaskGrouping, rowIndexToTasksMap, maxLevelLength, fullRowHeight]);


  const groupedIndexes = useGroupedVirtualization(
    ganttTaskContentRef,
    rowIndexToTasksMap,
    fullRowHeight,
  );

  const optimizedIndexes = useOptimizedList(
    ganttTaskContentRef,
    "scrollTop",
    fullRowHeight
  );

  const renderedRowIndexes = enableTaskGrouping
    ? groupedIndexes
    : optimizedIndexes;

  const {
    checkHasCopyTasks,
    checkHasCutTasks,
    copyIdsMirror,
    copySelectedTasks,
    copyTask,
    cutIdsMirror,
    cutSelectedTasks,
    cutTask,
    resetSelectedTasks,
    selectTaskOnMouseDown,
    selectedIdsMirror
  } = useSelection(taskToRowIndexMap, rowIndexToTaskMap, checkTaskIdExists);

  const getDate = useCallback(
    (index: number) => getDateByOffset(startDate, index, viewMode),
    [startDate, viewMode]
  );

  /**
   * With a fixed calendar in the week view the first and last columns are
   * partial weeks that start/end outside of the configured period.
   * Headers are therefore derived from the Thursday of the column (which
   * defines the ISO week), limited to the configured period.
   */
  const getCalendarDate = useCallback(
    (index: number) => {
      const date = getDate(index);

      if (!fixedCalendar || viewMode !== ViewMode.Week) {
        return date;
      }

      const from = new Date(fixedCalendar.startDate);
      const to = new Date(fixedCalendar.endDate);

      if (isNaN(from.getTime()) || isNaN(to.getTime())) {
        return date;
      }

      const min = from <= to ? from : to;
      const max = from <= to ? to : from;
      const thursday = addDays(date, 4);

      if (thursday < min) {
        return min;
      }

      return thursday > max ? max : thursday;
    },
    [getDate, fixedCalendar, viewMode]
  );

  const dateFormats = useMemo<DateFormats>(
    () => ({
      ...defaultDateFormats,
      ...dateFormatsProp
    }),
    [dateFormatsProp]
  );

  const dateSetup = useMemo<DateSetup>(
    () => ({
      dateFormats,
      dateLocale,
      isUnknownDates,
      preStepsCount,
      viewMode
    }),
    [dateFormats, dateLocale, isUnknownDates, preStepsCount, viewMode]
  );

  const { checkIsHoliday, adjustTaskToWorkingDates } = useHolidays({
    checkIsHolidayProp,
    dateSetup,
    isAdjustToWorkingDates,
    minTaskDate,
    roundDate,
    dateMoveStep
  });

  const svgWidth = useMemo(
    () =>
      (fixedCalendar ? datesLength : Math.max(MINIMUM_DISPLAYED_TIME_UNIT, datesLength)) *
      distances.columnWidth,
    [datesLength, distances, fixedCalendar]
  );

  const getDateX = useCallback(
    (date: Date) => {
      const x = taskXCoordinate(date, startDate, viewMode, distances.columnWidth);

      if (rtl) {
        return svgWidth - x;
      }

      return x;
    },
    [distances, rtl, startDate, svgWidth, viewMode]
  );

  const taskVisibilityMirrorByFixedCalendar = useMemo(() => {
    if (!fixedCalendar) {
      return null;
    }

    const calendarEndDate = getDateByOffset(startDate, datesLength, viewMode);
    const res: Record<string, true> = {};

    for (const task of tasks) {
      if (task.type === "empty" || task.type === "user") {
        continue;
      }

      if (task.end > startDate && task.start < calendarEndDate) {
        res[task.id] = true;
      }
    }

    return res;
  }, [fixedCalendar, tasks, startDate, datesLength, viewMode]);

  const visibleTaskBarsMirror = useMemo(() => {
    if (!taskVisibilityMirrorByFixedCalendar) {
      return visibleTasksMirror;
    }

    const res: Record<string, true> = {};

    Object.keys(visibleTasksMirror).forEach(taskId => {
      if (taskVisibilityMirrorByFixedCalendar[taskId]) {
        res[taskId] = true;
      }
    });

    return res;
  }, [visibleTasksMirror, taskVisibilityMirrorByFixedCalendar]);

  const renderedColumnIndexes = useOptimizedList(
    ganttTaskRootRef,
    "scrollLeft",
    distances.columnWidth
  );

  const svgClientWidth = renderedColumnIndexes && renderedColumnIndexes[4];

  const countTaskCoordinates = useCallback(
    (task: Task) => {
      if (enableTaskGrouping) {

        return countTaskCoordinatesWithGrouping(
          task,
          rowIndexToTasksMap,
          startDate,
          viewMode,
          rtl,
          fullRowHeight,
          taskHeight,
          taskYOffset,
          distances,
          svgWidth,
          0
        );
      }

      // fallback to default coordinate logic
      return defaultCountTaskCoordinates(
        task,
        taskToRowIndexMap,
        startDate,
        viewMode,
        rtl,
        fullRowHeight,
        taskHeight,
        taskYOffset,
        distances,
        svgWidth
      );
    },
    [
      enableTaskGrouping,
      childTasksMap,
      taskToRowIndexMap,
      startDate,
      viewMode,
      rtl,
      fullRowHeight,
      taskHeight,
      taskYOffset,
      distances,
      svgWidth
    ]
  );

  const mapTaskToCoordinates = useMemo(() =>
    enableTaskGrouping
      ? getMapTaskToCoordinatesWithGrouping(
        tasks,
        visibleTasksMirror,
        rowIndexToTasksMap,
        startDate,
        viewMode,
        rtl,
        fullRowHeight,
        taskHeight,
        taskYOffset,
        distances,
        svgWidth
      )
      : getMapTaskToCoordinates(
        tasks,
        visibleTasksMirror,
        taskToRowIndexMap,
        startDate,
        viewMode,
        rtl,
        fullRowHeight,
        taskHeight,
        taskYOffset,
        distances,
        svgWidth
      ),
    [
      tasks,
      visibleTasksMirror,
      rowIndexToTasksMap,
      taskToRowIndexMap,
      startDate,
      viewMode,
      rtl,
      fullRowHeight,
      taskHeight,
      taskYOffset,
      distances,
      svgWidth,
      enableTaskGrouping
    ]
  );

  const scrollToTask = useCallback(
    (task: Task) => {
      const { x1 } = getTaskCoordinatesDefault(task, mapTaskToCoordinates);

      setScrollXProgrammatically(x1 - 100);
    },
    [mapTaskToCoordinates, setScrollXProgrammatically]
  );

  const [dependencyMap, dependentMap, dependencyMarginsMap] = useMemo(
    () =>
      getDependencyMapAndWarnings(
        tasks,
        visibleTasksMirror,
        tasksMap,
        mapTaskToCoordinates,
        fullRowHeight,
        isShowDependencyWarnings,
        isShowCriticalPath
      ),
    [
      tasks,
      visibleTasksMirror,
      tasksMap,
      mapTaskToCoordinates,
      fullRowHeight,
      isShowDependencyWarnings,
      isShowCriticalPath
    ]
  );

  const criticalPaths = useMemo(() => {
    if (isShowCriticalPath) {
      return getCriticalPath(
        rootTasksMap,
        childTasksMap,
        tasksMap,
        dependencyMarginsMap,
        dependencyMap
      );
    }

    return null;
  }, [
    isShowCriticalPath,
    rootTasksMap,
    childTasksMap,
    tasksMap,
    dependencyMarginsMap,
    dependencyMap
  ]);

  const taskToHasDependencyWarningMap = useMemo(() => {
    if (!isShowDependencyWarnings) {
      return null;
    }

    return getTaskToHasDependencyWarningMap(dependencyMarginsMap);
  }, [dependencyMarginsMap, isShowDependencyWarnings]);

  useEffect(() => {
    if (rtl) {
      setScrollXProgrammatically(datesLength * distances.columnWidth);
    }
  }, [datesLength, distances, rtl, setScrollXProgrammatically, scrollX]);

  useEffect(() => {
    if (
      (viewDate && !currentViewDate) ||
      (viewDate && currentViewDate?.valueOf() !== viewDate.valueOf())
    ) {
      const index = getDatesDiff(viewDate, startDate, viewMode);

      if (index < 0) {
        return;
      }
      setCurrentViewDate(viewDate);
      setScrollXProgrammatically(distances.columnWidth * index);
    }
  }, [
    currentViewDate,
    distances,
    setCurrentViewDate,
    setScrollXProgrammatically,
    startDate,
    viewDate,
    viewMode
  ]);

  // scroll events
  useEffect(() => {
    const handleWheel = (event: WheelEvent) => {
      if (onWheel) {
        onWheel(event);
      }

      // do nothing special to let the default navigator behavior that will scroll
    };

    const wrapperNode = wrapperRef.current;

    // subscribe if scrol necessary
    if (wrapperNode) {
      wrapperNode.addEventListener("wheel", handleWheel, {
        passive: false
      });
    }

    return () => {
      if (wrapperNode) {
        wrapperNode.removeEventListener("wheel", handleWheel);
      }
    };
  }, [wrapperRef, onWheel]);

  /**
   * Handles arrow keys events and transform it to new scroll
   */
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const { columnWidth, rowHeight } = distances;
    event.preventDefault();
    let newScrollY = ganttTaskContentRef.current.scrollTop;
    let newScrollX = scrollX;
    let isX = true;
    switch (event.key) {
      case "Down": // IE/Edge specific value
      case "ArrowDown":
        newScrollY += rowHeight;
        isX = false;
        break;
      case "Up": // IE/Edge specific value
      case "ArrowUp":
        newScrollY -= rowHeight;
        isX = false;
        break;
      case "Left":
      case "ArrowLeft":
        newScrollX -= columnWidth;
        break;
      case "Right": // IE/Edge specific value
      case "ArrowRight":
        newScrollX += columnWidth;
        break;
    }
    if (isX) {
      if (newScrollX < 0) {
        newScrollX = 0;
      } else if (newScrollX > svgWidth) {
        newScrollX = svgWidth;
      }
      setScrollXProgrammatically(newScrollX);
    } else {
      setScrollYProgrammatically(newScrollY);
    }
  };

  const handleExpanderClick = useCallback(
    (clickedTask: Task) => {
      if (onChangeExpandState) {
        onChangeExpandState({
          ...clickedTask,
          hideChildren: !clickedTask.hideChildren
        });
      } else {
        //otherwise change the internal state
        setSortedTasks(prev => {
          return prev.map(task => {
            if (clickedTask.id === task.id) {
              return { ...task, hideChildren: !clickedTask.hideChildren };
            }
            return task;
          });
        });
      }
    },
    [onChangeExpandState]
  );

  const onCollapseAll = () => {
    setSortedTasks(prev =>
      prev.map(task => ({ ...task, hideChildren: true }))
    );
  };

  const onExpandFirstLevel = () => {
    setSortedTasks((prev) =>
      prev.map(task => {
        // If a task is a top-level task, show its children
        if (!task.parent) {
          return { ...task, hideChildren: false };
        }
        // For non-top-level tasks, collapse them by default
        return { ...task, hideChildren: true };
      })
    );
  };


  const onExpandAll = () => {
    setSortedTasks(prev =>
      prev.map(task => ({ ...task, hideChildren: false }))
    );
  };

  const getMetadata = useCallback(
    (changeAction: ChangeAction) =>
      getChangeTaskMetadata({
        adjustTaskToWorkingDates,
        changeAction,
        childTasksMap: childTasksMap,
        dependentMap,
        mapTaskToGlobalIndex,
        isUpdateDisabledParentsOnChange,
        isMoveChildsWithParent,
        tasksMap: tasksMap
      }),
    [
      adjustTaskToWorkingDates,
      childTasksMap,
      dependentMap,
      isMoveChildsWithParent,
      isUpdateDisabledParentsOnChange,
      mapTaskToGlobalIndex,
      tasksMap
    ]
  );

  /**
   * Result is not readonly for optimization
   */
  const prepareSuggestions = useCallback(
    (suggestions: readonly OnDateChangeSuggestionType[]): TaskOrEmpty[] => {
      const prevTasks = [...tasks];

      const nextTasks = prevTasks;

      suggestions.forEach(([start, end, task, index]) => {
        nextTasks[index] = {
          ...task,
          start,
          end
        };
      });

      return nextTasks;
    },
    [tasks]
  );

  const handleEditTask = useCallback(
    (task: TaskOrEmpty) => {
      if (!onEditTaskClick && (!onEditTask || !onChangeTasks)) {
        return;
      }

      const { id, comparisonLevel = 1 } = task;

      const indexesOnLevel = mapTaskToGlobalIndex.get(comparisonLevel);

      if (!indexesOnLevel) {
        throw new Error(`Indexes are not found for level ${comparisonLevel}`);
      }

      const taskIndex = indexesOnLevel.get(id);

      if (typeof taskIndex !== "number") {
        throw new Error(`Index is not found for task ${id}`);
      }

      if (onEditTaskClick) {
        onEditTaskClick(task, taskIndex, (changedTask: TaskOrEmpty) =>
          getMetadata({
            type: "change",
            task: changedTask
          })
        );
      } else if (onEditTask && onChangeTasks) {
        onEditTask(task).then(nextTask => {
          if (!nextTask) {
            return;
          }

          const [, , , suggestions] = getMetadata({
            type: "change",
            task: nextTask
          });

          const withSuggestions = prepareSuggestions(suggestions);

          withSuggestions[taskIndex] = nextTask;

          onChangeTasks(withSuggestions, {
            type: "edit_task"
          });
        });
      }
    },
    [
      onChangeTasks,
      onEditTask,
      onEditTaskClick,
      getMetadata,
      mapTaskToGlobalIndex,
      prepareSuggestions
    ]
  );

  const handleAddChilds = useCallback(
    (parent: Task, descendants: readonly TaskOrEmpty[]) => {
      if (!onChangeTasks) {
        return;
      }

      const addedIdsMap = new Map<number, Set<string>>();

      descendants.forEach(descendant => {
        const { id: descendantId, comparisonLevel = 1 } = descendant;

        const addedIdsAtLevelSet =
          addedIdsMap.get(comparisonLevel) || new Set<string>();

        addedIdsAtLevelSet.add(descendantId);

        addedIdsMap.set(comparisonLevel, addedIdsAtLevelSet);
      });

      const [addedChildsByLevelMap, addedRootsByLevelMap] = getChildsAndRoots(
        descendants,
        descendant => {
          const { comparisonLevel = 1, parent } = descendant;

          if (!parent) {
            return true;
          }

          const addedIdsAtLevelSet = addedIdsMap.get(comparisonLevel);

          if (!addedIdsAtLevelSet) {
            throw new Error(`Ids are not found at level ${comparisonLevel}`);
          }

          return !addedIdsAtLevelSet.has(parent);
        }
      );

      const [, [{ index: taskIndex }], , suggestions] = getMetadata({
        type: "add-childs",
        parent,
        addedIdsMap,
        addedChildsByLevelMap,
        addedRootsByLevelMap,
        descendants
      });

      const withSuggestions = prepareSuggestions(suggestions);

      descendants.forEach((descendant, index) => {
        const { parent: parentId, comparisonLevel = 1 } = descendant;

        const addedIdsAtLevelSet = addedIdsMap.get(comparisonLevel);

        if (!addedIdsAtLevelSet) {
          throw new Error(`Ids are not found at level ${comparisonLevel}`);
        }

        const nextTask =
          !parentId || !addedIdsAtLevelSet.has(parentId)
            ? {
              ...descendant,
              parent: parent.id
            }
            : descendant;

        withSuggestions.splice(taskIndex + 1 + index, 0, nextTask);
      });

      onChangeTasks(withSuggestions, {
        type: "add_tasks"
      });
    },
    [onChangeTasks, getMetadata, prepareSuggestions]
  );

  const handleAddTask = useCallback(
    (task: Task) => {
      if (onAddTaskClick) {
        onAddTaskClick(task, (newTask: TaskOrEmpty) =>
          getMetadata({
            type: "add-childs",
            parent: task,
            descendants: [newTask],
            addedIdsMap: new Map([
              [newTask.comparisonLevel || 1, new Set([newTask.id])]
            ]),
            addedChildsByLevelMap: new Map([
              [newTask.comparisonLevel || 1, new Map()]
            ]),
            addedRootsByLevelMap: new Map([
              [newTask.comparisonLevel || 1, [newTask]]
            ])
          })
        );
      } else if (onAddTask && onChangeTasks) {
        onAddTask(task).then(nextTask => {
          if (!nextTask) {
            return;
          }

          handleAddChilds(task, [nextTask]);
        });
      }
    },
    [
      handleAddChilds,
      onAddTask,
      onAddTaskClick,
      onChangeTasks,
      getMetadata,
      prepareSuggestions
    ]
  );

  const xStep = useMemo(() => {
    const secondDate = getDateByOffset(startDate, 1, viewMode);

    const dateDelta =
      secondDate.getTime() -
      startDate.getTime() -
      secondDate.getTimezoneOffset() * 60 * 1000 +
      startDate.getTimezoneOffset() * 60 * 1000;

    const newXStep = (timeStep * distances.columnWidth) / dateDelta;

    return newXStep;
  }, [distances, startDate, timeStep, viewMode]);

  const onDateChange = useCallback(
    (action: BarMoveAction, changedTask: Task, originalTask: Task) => {
      const adjustedTask = adjustTaskToWorkingDates({
        action,
        changedTask,
        originalTask,
        roundDate
      });

      const changeAction: ChangeAction =
        action === "move"
          ? {
            type: "change_start_and_end",
            task: adjustedTask,
            changedTask,
            originalTask
          }
          : {
            type: "change",
            task: adjustedTask
          };

      const [dependentTasks, taskIndexes, parents, suggestions] =
        getMetadata(changeAction);

      const taskIndex = taskIndexes[0].index;

      if (onDateChangeProp) {
        onDateChangeProp(
          adjustedTask,
          dependentTasks,
          taskIndex,
          parents,
          suggestions
        );
      }

      if (onChangeTasks) {
        const withSuggestions = prepareSuggestions(suggestions);
        withSuggestions[taskIndex] = adjustedTask;
        onChangeTasks(withSuggestions, {
          type: "date_change"
        });
      }
    },
    [
      adjustTaskToWorkingDates,
      getMetadata,
      prepareSuggestions,
      onChangeTasks,
      onDateChangeProp
    ]
  );

  const onProgressChange = useCallback(
    (task: Task) => {
      const [dependentTasks, taskIndexes] = getMetadata({
        type: "change",
        task
      });

      const taskIndex = taskIndexes[0].index;

      if (onProgressChangeProp) {
        onProgressChangeProp(task, dependentTasks, taskIndex);
      }

      if (onChangeTasks) {
        const nextTasks = [...tasks];
        nextTasks[taskIndex] = task;
        onChangeTasks(nextTasks, {
          type: "progress_change"
        });
      }
    },
    [getMetadata, onChangeTasks, onProgressChangeProp, childTasksMap]
  );

  const [changeInProgress, handleTaskDragStart] = useTaskDrag({
    childTasksMap,
    dependentMap,
    ganttSVGRef,
    mapTaskToCoordinates,
    mapTaskToGlobalIndex,
    onDateChange,
    onProgressChange,
    rtl,
    roundDate,
    dateMoveStep,
    scrollToLeftStep,
    scrollToRightStep,
    scrollX,
    setScrollXProgrammatically,
    svgClientWidth,
    svgWidth,
    tasksMap,
    timeStep,
    xStep
  });

  const {
    tooltipTask,
    tooltipX,
    tooltipY,
    tooltipStrategy,
    setFloatingRef,
    getFloatingProps,
    onChangeTooltipTask
  } = useTaskTooltip(changeInProgress);

  const handleDeleteTasks = useCallback(
    (tasksForDelete: readonly TaskOrEmpty[]) => {
      if (!onDelete && !onChangeTasks) {
        return;
      }

      onChangeTooltipTask(null, null);

      const deletedIdsMap = new Map<number, Set<string>>();

      tasksForDelete.forEach(task => {
        const { id: taskId, comparisonLevel = 1 } = task;

        const deletedIdsAtLevel =
          deletedIdsMap.get(comparisonLevel) || new Set<string>();
        deletedIdsAtLevel.add(taskId);

        deletedIdsMap.set(comparisonLevel, deletedIdsAtLevel);
      });

      const [dependentTasks, taskIndexes, parents, suggestions] = getMetadata({
        type: "delete",
        tasks: tasksForDelete,
        deletedIdsMap
      });

      if (onDelete) {
        onDelete(
          tasksForDelete,
          dependentTasks,
          taskIndexes,
          parents,
          suggestions
        );
      }

      if (onChangeTasks) {
        let withSuggestions = prepareSuggestions(suggestions);

        suggestions.forEach(([start, end, task, index]) => {
          withSuggestions[index] = {
            ...task,
            start,
            end
          };
        });

        const deletedIndexesSet = new Set(
          taskIndexes.map(({ index }) => index)
        );

        withSuggestions = withSuggestions.filter(
          (_, index) => !deletedIndexesSet.has(index)
        );

        onChangeTasks(withSuggestions, {
          type: "delete_task",
          payload: {
            tasks: tasksForDelete,
            taskIndexes: [...deletedIndexesSet]
          }
        });
      }
    },
    [
      getMetadata,
      onChangeTasks,
      onDelete,
      prepareSuggestions,
      onChangeTooltipTask
    ]
  );

  const handleMoveTaskAfter = useCallback(
    (target: TaskOrEmpty, taskForMove: TaskOrEmpty) => {
      if (!onMoveTaskAfter && !onChangeTasks) {
        return;
      }

      onChangeTooltipTask(null, null);

      const [dependentTasks, taskIndexes, parents, suggestions] = getMetadata({
        type: "move-after",
        target,
        taskForMove
      });

      const taskIndex = taskIndexes[0].index;

      const { id, comparisonLevel = 1 } = taskForMove;

      const indexesOnLevel = mapTaskToGlobalIndex.get(comparisonLevel);

      if (!indexesOnLevel) {
        throw new Error(`Indexes are not found for level ${comparisonLevel}`);
      }

      const taskForMoveIndex = indexesOnLevel.get(id);

      if (typeof taskForMoveIndex !== "number") {
        throw new Error(`Index is not found for task ${id}`);
      }

      if (onMoveTaskAfter) {
        onMoveTaskAfter(
          target,
          taskForMove,
          dependentTasks,
          taskIndex,
          taskForMoveIndex,
          parents,
          suggestions
        );
      }

      if (onChangeTasks) {
        const withSuggestions = prepareSuggestions(suggestions);

        const isMovedTaskBefore = taskForMoveIndex < taskIndex;

        withSuggestions.splice(taskForMoveIndex, 1);
        withSuggestions.splice(
          isMovedTaskBefore ? taskIndex : taskIndex + 1,
          0,
          {
            ...taskForMove,
            parent: target.parent
          }
        );

        onChangeTasks(withSuggestions, {
          type: "move_task_after"
        });
      }
    },
    [
      getMetadata,
      onChangeTasks,
      onMoveTaskAfter,
      mapTaskToGlobalIndex,
      prepareSuggestions,
      onChangeTooltipTask
    ]
  );

  const handleMoveTaskBefore = useCallback(
    (target: TaskOrEmpty, taskForMove: TaskOrEmpty) => {
      if (!onMoveTaskBefore && !onChangeTasks) {
        return;
      }

      onChangeTooltipTask(null, null);

      const [dependentTasks, taskIndexes, parents, suggestions] = getMetadata({
        type: "move-before",
        target,
        taskForMove
      });

      const taskIndex = taskIndexes[0].index;

      const { id, comparisonLevel = 1 } = taskForMove;

      const indexesOnLevel = mapTaskToGlobalIndex.get(comparisonLevel);

      if (!indexesOnLevel) {
        throw new Error(`Indexes are not found for level ${comparisonLevel}`);
      }

      const taskForMoveIndex = indexesOnLevel.get(id);

      if (typeof taskForMoveIndex !== "number") {
        throw new Error(`Index is not found for task ${id}`);
      }

      if (onMoveTaskBefore) {
        onMoveTaskBefore(
          target,
          taskForMove,
          dependentTasks,
          taskIndex,
          taskForMoveIndex,
          parents,
          suggestions
        );
      }

      if (onChangeTasks) {
        const withSuggestions = prepareSuggestions(suggestions);

        const isMovedTaskBefore = taskForMoveIndex < taskIndex;

        withSuggestions.splice(taskForMoveIndex, 1);
        withSuggestions.splice(
          isMovedTaskBefore ? taskIndex - 1 : taskIndex,
          0,
          {
            ...taskForMove,
            parent: target.parent
          }
        );

        onChangeTasks(withSuggestions, {
          type: "move_task_before"
        });
      }
    },
    [
      getMetadata,
      onChangeTasks,
      onMoveTaskBefore,
      mapTaskToGlobalIndex,
      prepareSuggestions,
      onChangeTooltipTask
    ]
  );

  const handleMoveTasksInside = useCallback(
    (parent: Task, childs: readonly TaskOrEmpty[]) => {
      if (!onMoveTaskInside && !onChangeTasks) {
        return;
      }

      onChangeTooltipTask(null, null);

      const { comparisonLevel = 1 } = parent;

      const indexesAtLevel = mapTaskToGlobalIndex.get(comparisonLevel);

      if (!indexesAtLevel) {
        throw new Error(`Indexes are not found at level ${comparisonLevel}`);
      }

      const childIndexes: number[] = [];
      const movedIdsMap = new Map<number, Set<string>>();

      childs.forEach(child => {
        const { id: childId, comparisonLevel: childComparisonLevel = 1 } =
          child;

        const movedIdsAtLevelSet =
          movedIdsMap.get(childComparisonLevel) || new Set<string>();
        movedIdsAtLevelSet.add(childId);
        movedIdsMap.set(childComparisonLevel, movedIdsAtLevelSet);

        if (comparisonLevel !== childComparisonLevel) {
          return;
        }

        const childIndex = indexesAtLevel.get(childId);

        if (typeof childIndex !== "number") {
          return;
        }

        childIndexes.push(childIndex);
      });

      const [dependentTasks, parentIndexes, parents, suggestions] = getMetadata(
        {
          type: "move-inside",
          parent,
          childs,
          movedIdsMap
        }
      );

      const parentIndex = parentIndexes[0].index;

      if (onMoveTaskInside) {
        onMoveTaskInside(
          parent,
          childs,
          dependentTasks,
          parentIndex,
          childIndexes,
          parents,
          suggestions
        );
      }

      if (onChangeTasks) {
        let withSuggestions = prepareSuggestions(suggestions);

        const parentDisplacement = childIndexes.filter(
          childIndex => childIndex < parentIndex
        ).length;
        const childIndexesSet = new Set(childIndexes);

        withSuggestions = withSuggestions.filter(
          (_, index) => !childIndexesSet.has(index)
        );

        const startNewChildIndex = parentIndex - parentDisplacement + 1;

        childs.forEach((child, indexInChildsArray) => {
          withSuggestions.splice(startNewChildIndex + indexInChildsArray, 0, {
            ...child,
            parent: parent.id
          });
        });

        onChangeTasks(withSuggestions, {
          type: "move_task_inside"
        });
      }
    },
    [
      getMetadata,
      onChangeTasks,
      onMoveTaskInside,
      mapTaskToGlobalIndex,
      prepareSuggestions,
      onChangeTooltipTask
    ]
  );

  const fixStartPosition = useCallback<FixPosition>(
    (task, date, index) => {
      if (fixStartPositionProp) {
        fixStartPositionProp(task, date, index);
      }

      if (onChangeTasks) {
        const nextTasks = [...tasks];
        nextTasks[index] = {
          ...task,
          start: date
        };

        onChangeTasks(nextTasks, {
          type: "fix_start_position"
        });
      }
    },
    [fixStartPositionProp, onChangeTasks, tasks]
  );

  const fixEndPosition = useCallback<FixPosition>(
    (task, date, index) => {
      if (fixEndPositionProp) {
        fixEndPositionProp(task, date, index);
      }

      if (onChangeTasks) {
        const nextTasks = [...tasks];
        nextTasks[index] = {
          ...task,
          end: date
        };

        onChangeTasks(nextTasks, {
          type: "fix_end_position"
        });
      }
    },
    [fixEndPositionProp, onChangeTasks, tasks]
  );

  const onFixDependencyPosition = useCallback<OnDateChange>(
    (task, dependentTasks, taskIndex, parents, suggestions) => {
      if (onFixDependencyPositionProp) {
        onFixDependencyPositionProp(
          task,
          dependentTasks,
          taskIndex,
          parents,
          suggestions
        );
      }

      if (onChangeTasks) {
        const nextTasks = [...tasks];
        nextTasks[taskIndex] = task;

        onChangeTasks(nextTasks, {
          type: "fix_dependency_position"
        });
      }
    },
    [onFixDependencyPositionProp, onChangeTasks, tasks]
  );

  const handleFixDependency = useCallback(
    (task: Task, delta: number) => {
      const { start, end } = task;

      const newStart = new Date(start.getTime() + delta);
      const newEnd = new Date(end.getTime() + delta);

      const newChangedTask = {
        ...task,
        start: newStart,
        end: newEnd
      };

      const [dependentTasks, taskIndexes, parents, suggestions] = getMetadata({
        type: "change",
        task: newChangedTask
      });

      const taskIndex = taskIndexes[0].index;

      onFixDependencyPosition(
        newChangedTask,
        dependentTasks,
        taskIndex,
        parents,
        suggestions
      );
    },
    [getMetadata, onFixDependencyPosition]
  );

  const onRelationChange = useCallback<OnRelationChange>(
    (from, to, isOneDescendant) => {
      if (onRelationChangeProp) {
        onRelationChangeProp(from, to, isOneDescendant);
      }

      if (onChangeTasks) {
        if (isOneDescendant) {
          return;
        }

        const nextTasks = [...tasks];

        const [taskFrom, targetFrom, fromIndex] = from;
        const [taskTo, targetTo, toIndex] = to;

        const newDependency: Dependency = {
          sourceId: taskFrom.id,
          sourceTarget: targetFrom,
          ownTarget: targetTo
        };

        nextTasks[toIndex] = {
          ...taskTo,
          dependencies: taskTo.dependencies
            ? [
              ...taskTo.dependencies.filter(
                ({ sourceId }) => sourceId !== taskFrom.id
              ),
              newDependency
            ]
            : [newDependency]
        };

        nextTasks[fromIndex] = {
          ...taskFrom,
          dependencies: taskFrom.dependencies
            ? taskFrom.dependencies.filter(
              ({ sourceId }) => sourceId !== taskTo.id
            )
            : undefined
        };

        onChangeTasks(nextTasks, {
          type: "relation_change"
        });
      }
    },
    [onRelationChangeProp, onChangeTasks, tasks]
  );

  const onArrowDoubleClick = useCallback(
    (taskFrom: Task, taskTo: Task) => {
      if (!onArrowDoubleClickProp && !onChangeTasks) {
        return;
      }

      const { comparisonLevel = 1 } = taskFrom;

      const indexesOnLevel = mapTaskToGlobalIndex.get(comparisonLevel);

      if (!indexesOnLevel) {
        throw new Error(`Indexes are not found for level ${comparisonLevel}`);
      }

      const taskFromIndex = indexesOnLevel.get(taskFrom.id);

      if (typeof taskFromIndex !== "number") {
        throw new Error(`Index is not found for task ${taskFrom.id}`);
      }

      const taskToIndex = indexesOnLevel.get(taskTo.id);

      if (typeof taskToIndex !== "number") {
        throw new Error(`Index is not found for task ${taskTo.id}`);
      }

      if (onArrowDoubleClickProp) {
        onArrowDoubleClickProp(taskFrom, taskFromIndex, taskTo, taskToIndex);
      }

      if (onChangeTasks && isDeleteDependencyOnDoubleClick) {
        const nextTasks = [...tasks];
        nextTasks[taskToIndex] = {
          ...taskTo,
          dependencies: taskTo.dependencies
            ? taskTo.dependencies.filter(
              ({ sourceId }) => sourceId !== taskFrom.id
            )
            : undefined
        };

        onChangeTasks(nextTasks, {
          type: "delete_relation",
          payload: {
            taskFrom,
            taskFromIndex,
            taskTo,
            taskToIndex
          }
        });
      }
    },
    [
      isDeleteDependencyOnDoubleClick,
      mapTaskToGlobalIndex,
      onArrowDoubleClickProp,
      onChangeTasks,
      tasks
    ]
  );

  const handleAction = useHandleAction({
    checkTaskIdExists,
    childTasksMap,
    copyIdsMirror,
    copySelectedTasks,
    copyTask,
    cutIdsMirror,
    cutSelectedTasks,
    cutTask,
    handleAddChilds,
    handleDeleteTasks,
    handleMoveTasksInside,
    makeCopies,
    resetSelectedTasks,
    selectedIdsMirror,
    tasksMap
  });

  const [ganttRelationEvent, handleBarRelationStart] = useCreateRelation({
    distances,
    ganttSVGRef,
    mapTaskToCoordinates,
    mapTaskToGlobalIndex,
    onRelationChange,
    rtl,
    taskHalfHeight,
    tasksMap,
    visibleTasks
  });

  // Compute the task coordinates used to display the task
  const getTaskCurrentState = useGetTaskCurrentState({
    adjustTaskToWorkingDates,
    changeInProgress,
    isAdjustToWorkingDates,
    isMoveChildsWithParent,
    isUpdateDisabledParentsOnChange,
    mapTaskToCoordinates,
    roundDate,
    tasksMap,
    dateMoveStep
  });

  const getTaskCoordinates = useCallback(
    (task: Task) => countTaskCoordinates(getTaskCurrentState(task)),
    [countTaskCoordinates, getTaskCurrentState]
  );


  const contextMenuOptions = useMemo<ContextMenuOptionType[]>(() => {
    if (contextMenuOptionsProp) {
      return contextMenuOptionsProp;
    }

    return [cutOption, copyOption, pasteOption, deleteOption];
  }, [contextMenuOptionsProp]);

  /**
   * Prevent crash after task delete
   */
  const tooltipTaskFromMap = useMemo(() => {
    if (!tooltipTask) {
      return null;
    }

    if (tooltipTask.source === "__gantt_task_react_segment_tooltip__") {
      return tooltipTask;
    }

    const { id, comparisonLevel = 1 } = tooltipTask;

    if (changeInProgress) {
      const { changedTask } = changeInProgress;

      if (
        changedTask.id === id &&
        (changedTask.comparisonLevel || 1) === comparisonLevel
      ) {
        return changedTask;
      }
    }

    const tasksMapOnLevel = tasksMap.get(comparisonLevel);

    if (!tasksMapOnLevel) {
      return null;
    }

    const resTask = tasksMapOnLevel.get(id);

    if (!resTask || resTask.type === "empty" || resTask.type === "user") {
      return null;
    }

    return resTask;
  }, [tooltipTask, tasksMap, changeInProgress]);

  const additionalLeftSpace = changeInProgress?.additionalLeftSpace || 0;
  const additionalRightSpace = changeInProgress?.additionalRightSpace || 0;

  const additionalStartColumns = useMemo(
    () => Math.ceil(additionalLeftSpace / distances.columnWidth),
    [additionalLeftSpace, distances]
  );

  const [defaultStartColumnIndex, defaultEndColumnIndex] =
    renderedColumnIndexes || [0, -1];

  const rawStartColumnIndex = defaultStartColumnIndex - additionalStartColumns;
  const rawEndColumnIndex = defaultEndColumnIndex - additionalStartColumns + 1;

  const maxColumnIndex = Math.max(0, datesLength - 1);

  const startColumnIndex = fixedCalendar
    ? 0
    : rawStartColumnIndex;

  const endColumnIndex = fixedCalendar
    ? maxColumnIndex
    : rawEndColumnIndex;

  const fullSvgWidth = useMemo(
    () => svgWidth + additionalLeftSpace + additionalRightSpace,
    [additionalLeftSpace, additionalRightSpace, svgWidth]
  );

  const gridProps: GridProps = {
    additionalLeftSpace,
    ganttFullHeight,
    columnWidth: distances.columnWidth,
    isUnknownDates,
    rtl,
    startDate,
    todayColor: colorStyles.todayColor,
    dividerColor: colorStyles.dividerColor,
    holidayBackgroundColor: colorStyles.holidayBackgroundColor,
    viewMode,
    startColumnIndex,
    endColumnIndex,
    checkIsHoliday,
    getDate,
    minTaskDate
  };

  const calendarProps: CalendarProps = useMemo<CalendarProps>(
    () => ({
      additionalLeftSpace,
      dateSetup,
      distances,
      endColumnIndex,
      fontFamily,
      fontSize,
      fullSvgWidth,
      getDate: getCalendarDate,
      isFixedCalendar: !!fixedCalendar && viewMode === ViewMode.Week,
      isUnknownDates,
      renderBottomHeader,
      renderTopHeader,
      rtl,
      startColumnIndex,
      colors
    }),
    [
      additionalLeftSpace,
      dateSetup,
      distances,
      endColumnIndex,
      fontFamily,
      fontSize,
      fullSvgWidth,
      getCalendarDate,
      fixedCalendar,
      viewMode,
      isUnknownDates,
      renderBottomHeader,
      renderTopHeader,
      rtl,
      startColumnIndex,
      colors
    ]
  );

  const onClickTask = (task: TaskOrEmpty) => {
    if (onClick) {
      onClick(task);
    }
  };

  const barProps: TaskGanttContentProps = useMemo(
    () => ({
      enableTaskGrouping,
      taskMap: tasksMap,
      rowIndexToTasksMap,
      authorizedRelations,
      additionalLeftSpace,
      additionalRightSpace,
      childOutOfParentWarnings,
      childTasksMap,
      colorStyles,
      comparisonLevels,
      criticalPaths,
      dependencyMap,
      dependentMap,
      distances,
      fixEndPosition,
      fixStartPosition,
      fontFamily,
      fontSize,
      fullRowHeight,
      ganttRelationEvent,
      getTaskCoordinates,
      getTaskGlobalIndexByRef,
      handleBarRelationStart,
      handleDeleteTasks,
      handleFixDependency,
      handleTaskDragStart,
      isShowDependencyWarnings,
      mapGlobalRowIndexToTask,
      onArrowDoubleClick,
      onClick: onClickTask,
      onDoubleClick,
      onFixDependencyPosition,
      onProgressChange,
      onRelationChange,
      renderedRowIndexes,
      rtl,
      selectTaskOnMouseDown,
      selectedIdsMirror,
      setTooltipTask: onChangeTooltipTask,
      taskHalfHeight,
      taskHeight,
      taskToHasDependencyWarningMap,
      taskToRowIndexMap,
      taskYOffset,
      timeStep,
      visibleTaskBarsMirror,
      getDateX,
      ContextualPalette,
      TaskDependencyContextualPalette
    }),
    [
      additionalLeftSpace,
      additionalRightSpace,
      enableTaskGrouping,
      tasksMap,
      rowIndexToTasksMap,
      checkIsHoliday,
      childOutOfParentWarnings,
      childTasksMap,
      colorStyles,
      comparisonLevels,
      criticalPaths,
      dependencyMap,
      dependentMap,
      distances,
      endColumnIndex,
      fixEndPosition,
      fixStartPosition,
      fontFamily,
      fontSize,
      fullRowHeight,
      ganttRelationEvent,
      getDate,
      getTaskCoordinates,
      getTaskGlobalIndexByRef,
      handleBarRelationStart,
      handleDeleteTasks,
      handleTaskDragStart,
      isShowDependencyWarnings,
      mapGlobalRowIndexToTask,
      mapTaskToCoordinates,
      onArrowDoubleClick,
      onChangeTooltipTask,
      onClick,
      onDoubleClick,
      onFixDependencyPosition,
      onProgressChange,
      onRelationChange,
      renderedRowIndexes,
      rtl,
      selectTaskOnMouseDown,
      selectedIdsMirror,
      startColumnIndex,
      taskHalfHeight,
      taskHeight,
      taskToHasDependencyWarningMap,
      taskToRowIndexMap,
      taskYOffset,
      timeStep,
      visibleTasks,
      visibleTaskBarsMirror,
      getDateX
    ]
  );

  const tableProps: TaskListProps = {
    TaskListHeader,
    TaskListTable,
    enableTaskGrouping,
    rowIndexToTasksMap,
    taskToRowIndexMap,
    canMoveTasks,
    canResizeColumns,
    childTasksMap,
    colors: colorStyles,
    columnsProp,
    cutIdsMirror,
    dateSetup,
    dependencyMap,
    distances,
    fontFamily,
    fontSize,
    fullRowHeight,
    ganttFullHeight,
    getTaskCurrentState,
    handleAddTask,
    handleDeleteTasks,
    handleEditTask,
    handleMoveTaskBefore,
    handleMoveTaskAfter,
    handleMoveTasksInside,
    handleOpenContextMenu,
    icons,
    isShowTaskNumbers,
    mapTaskToNestedIndex,
    onClick: onClickTask,
    onExpanderClick: handleExpanderClick,
    selectTaskOnMouseDown,
    selectedIdsMirror,
    scrollToTask,
    taskListContentRef,
    taskListRef,
    tasks: visibleTasks,
    onResizeColumn,
    onScrollTableListContentVertically: onScrollVertically,
    onCollapseAll,
    onExpandFirstLevel,
    onExpandAll
  };

  const displayTable = !columnsProp || columnsProp.length > 0;
  return (
    <div
      className={styles.wrapper}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      ref={wrapperRef}
      data-testid={`gantt-main`}
      style={{
        gridTemplateColumns: `${displayTable ? "max-content" : ""} auto`,
        background: colors.evenTaskBackgroundColor,
        color: colors.barLabelColor
      }}
    >
      {/* {columns.length > 0 && <TaskList {...tableProps} />} */}
      {displayTable && <TaskList {...tableProps} />}

      <TaskGantt
        barProps={barProps}
        calendarProps={calendarProps}
        distances={distances}
        fullRowHeight={fullRowHeight}
        fullSvgWidth={fullSvgWidth}
        ganttFullHeight={ganttFullHeight}
        ganttSVGRef={ganttSVGRef}
        gridProps={gridProps}
        ganttTaskContentRef={ganttTaskContentRef}
        onVerticalScrollbarScrollX={onVerticalScrollbarScrollX}
        ganttTaskRootRef={ganttTaskRootRef}
        onScrollGanttContentVertically={onScrollVertically}
        colors={colors}
      />

      {tooltipTaskFromMap && (
        <Tooltip
          tooltipX={tooltipX}
          tooltipY={tooltipY}
          tooltipStrategy={tooltipStrategy}
          setFloatingRef={setFloatingRef}
          getFloatingProps={getFloatingProps}
          fontFamily={fontFamily}
          fontSize={fontSize}
          task={tooltipTaskFromMap}
          TooltipContent={TooltipContent}
        />
      )}

      {enableTableListContextMenu && (
        <ContextMenu
          checkHasCopyTasks={checkHasCopyTasks}
          checkHasCutTasks={checkHasCutTasks}
          colors={colorStyles}
          contextMenu={contextMenu}
          distances={distances}
          handleAction={handleAction}
          handleCloseContextMenu={handleCloseContextMenu}
          options={contextMenuOptions}
        />
      )}
    </div>
  );
};
