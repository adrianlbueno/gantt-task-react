import React, { useMemo } from "react";

import { ColorStyles, Task } from "../../../types/public-types";
import styles from "./project.module.css";

type ProjectDisplayProps = {
  barCornerRadius: number;
  isCritical: boolean;
  isSelected: boolean;
  hasChildren: boolean;
  taskHeight: number;
  taskHalfHeight: number;
  taskYOffset: number;
  progressWidth: number;
  /* progress start point */
  progressX: number;
  task: Task;
  getDateX: (date: Date) => number;
  coordinatesOffsetX: number;
  setTooltipTask: (task: Task | null, element: Element | null) => void;
  startMoveFullTask: (clientX: number) => void;
  taskName: string;
  colorStyles: ColorStyles;
  width: number;
  x1: number;
  x2: number;
};

export const ProjectDisplay: React.FC<ProjectDisplayProps> = ({
  barCornerRadius,
  taskName,
  taskHalfHeight,
  taskHeight,
  isSelected,
  isCritical,
  colorStyles,
  progressWidth,
  progressX,
  task,
  getDateX,
  coordinatesOffsetX,
  setTooltipTask,
  taskYOffset,
  width,
  x1,
  x2,
  startMoveFullTask,
}) => {
  const SEGMENT_TOOLTIP_SOURCE = "__gantt_task_react_segment_tooltip__";

  const getReadableTextColor = (backgroundColor: string): string => {
    const color = backgroundColor.trim();

    const hex = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);

    if (hex) {
      const value = hex[1];
      const full = value.length === 3
        ? value
          .split("")
          .map(char => `${char}${char}`)
          .join("")
        : value;

      const r = parseInt(full.slice(0, 2), 16);
      const g = parseInt(full.slice(2, 4), 16);
      const b = parseInt(full.slice(4, 6), 16);

      const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      return luma > 0.62 ? "#1f1f1f" : "#ffffff";
    }

    const rgb = color.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);

    if (rgb) {
      const r = Math.min(255, Math.max(0, parseInt(rgb[1], 10)));
      const g = Math.min(255, Math.max(0, parseInt(rgb[2], 10)));
      const b = Math.min(255, Math.max(0, parseInt(rgb[3], 10)));
      const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      return luma > 0.62 ? "#1f1f1f" : "#ffffff";
    }

    return "#ffffff";
  };

  const barColor = useMemo(() => {
    if (isCritical) {
      if (isSelected) {
        return colorStyles.projectBackgroundSelectedCriticalColor;
      }

      return colorStyles.projectBackgroundCriticalColor;
    }

    if (isSelected) {
      return colorStyles.projectBackgroundSelectedColor;
    }

    return colorStyles.projectBackgroundColor;
  }, [isSelected, isCritical, colorStyles]);

  const processColor = useMemo(() => {
    if (isCritical) {
      if (isSelected) {
        return colorStyles.projectProgressSelectedCriticalColor;
      }

      return colorStyles.projectProgressCriticalColor;
    }

    if (isSelected) {
      return colorStyles.projectProgressSelectedColor;
    }

    return colorStyles.projectProgressColor;
  }, [isSelected, isCritical, colorStyles]);

  const projectLeftTriangle = [
    x1,
    taskYOffset + taskHeight / 2 - 1,
    x1,
    taskYOffset + taskHeight,
    x1 + 15,
    taskYOffset + taskHeight / 2 - 1,
  ].join(",");
  const projectRightTriangle = [
    x2,
    taskYOffset + taskHeight / 2 - 1,
    x2,
    taskYOffset + taskHeight,
    x2 - 15,
    taskYOffset + taskHeight / 2 - 1,
  ].join(",");

  const segments = useMemo(() => {
    if (!task.segments || task.segments.length === 0) {
      return [];
    }

    return task.segments.reduce<Array<{
      id: string;
      label?: string;
      color: string;
      start: Date;
      end: Date;
      x: number;
      width: number;
      labelColor: string;
      showLabel: boolean;
      clipPathId: string;
    }>>((res, segment) => {
      const start = new Date(segment.start);
      const end = new Date(segment.end);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return res;
      }

      if (end <= start) {
        return res;
      }

      const segmentStartX = getDateX(start) + coordinatesOffsetX;
      const segmentEndX = getDateX(end) + coordinatesOffsetX;

      const unclippedStartX = Math.min(segmentStartX, segmentEndX);
      const unclippedEndX = Math.max(segmentStartX, segmentEndX);

      const clippedStartX = Math.max(x1, unclippedStartX);
      const clippedEndX = Math.min(x2, unclippedEndX);

      if (clippedEndX <= clippedStartX) {
        return res;
      }

      const label = segment.label?.trim();
      const labelMinWidth = label ? label.length * 7 + 10 : 0;
      const clipPathId = `segment-label-clip-${task.id}-${segment.id}`.replace(
        /[^a-zA-Z0-9_-]/g,
        "_"
      );

      res.push({
        id: segment.id,
        label,
        color: segment.color,
        start,
        end,
        x: clippedStartX,
        width: clippedEndX - clippedStartX,
        labelColor: getReadableTextColor(segment.color),
        showLabel: Boolean(label) && clippedEndX - clippedStartX > labelMinWidth,
        clipPathId,
      });

      return res;
    }, []);
  }, [coordinatesOffsetX, getDateX, task.segments, x1, x2]);

  const hasSegments = segments.length > 0;
  const segmentY = taskYOffset + taskHalfHeight;
  const segmentHeight = taskHeight - taskHalfHeight;

  const stopInteraction: React.MouseEventHandler<SVGGElement> = event => {
    event.stopPropagation();
  };

  const stopTouchInteraction: React.TouchEventHandler<SVGGElement> = event => {
    event.stopPropagation();
  };

  return (
    <g
      data-testid={`task-project-${taskName}`}
      onMouseDown={e => {
        startMoveFullTask(e.clientX);
      }}
      onTouchStart={e => {
        const firstTouch = e.touches[0];

        if (firstTouch) {
          startMoveFullTask(firstTouch.clientX);
        }
      }}
      tabIndex={0}
      className={styles.projectWrapper}
    >
      {!hasSegments && (
        <>
          <rect
            fill={barColor}
            x={x1}
            width={width}
            y={taskYOffset}
            height={taskHeight}
            rx={barCornerRadius}
            ry={barCornerRadius}
            className={styles.projectBackground}
          />

          <rect
            x={progressX}
            width={progressWidth}
            y={taskYOffset}
            height={taskHeight}
            ry={barCornerRadius}
            rx={barCornerRadius}
            fill={processColor}
          />
        </>
      )}

      <rect
        fill={barColor}
        x={x1}
        width={width}
        y={taskYOffset}
        height={taskHalfHeight}
        rx={hasSegments ? 0 : barCornerRadius}
        ry={hasSegments ? 0 : barCornerRadius}
        className={styles.projectTop}
      />
      {!hasSegments && (
        <>
          <polygon
            className={styles.projectTop}
            points={projectLeftTriangle}
            fill={barColor}
          />
          <polygon
            className={styles.projectTop}
            points={projectRightTriangle}
            fill={barColor}
          />
        </>
      )}

      {hasSegments &&
        segments.map(segment => (
          <g
            key={segment.id}
            onMouseEnter={event => {
              setTooltipTask(
                {
                  ...task,
                  id: `${task.id}::segment::${segment.id}`,
                  name: segment.label || task.name,
                  start: segment.start,
                  end: segment.end,
                  progress: 0,
                  source: SEGMENT_TOOLTIP_SOURCE,
                },
                event.currentTarget
              );
            }}
            onMouseLeave={() => {
              setTooltipTask(null, null);
            }}
            onMouseDown={stopInteraction}
            onClick={stopInteraction}
            onDoubleClick={stopInteraction}
            onTouchStart={stopTouchInteraction}
          >
            <rect
              x={segment.x}
              width={segment.width}
              y={segmentY}
              height={segmentHeight}
              fill={segment.color}
            />

            {segment.showLabel && (
              <>
                <clipPath id={segment.clipPathId}>
                  <rect
                    x={segment.x}
                    y={segmentY}
                    width={segment.width}
                    height={segmentHeight}
                  />
                </clipPath>
                <text
                  x={segment.x + segment.width / 2}
                  y={segmentY + segmentHeight / 2}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={segment.labelColor}
                  fontSize="12"
                  clipPath={`url(#${segment.clipPathId})`}
                  style={{ pointerEvents: "none", userSelect: "none" }}
                >
                  {segment.label}
                </text>
              </>
            )}
          </g>
        ))}
    </g>
  );
};
