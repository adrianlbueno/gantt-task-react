import addDays from "date-fns/addDays";
import addHours from "date-fns/addHours";
import addMonths from "date-fns/addMonths";
import addWeeks from "date-fns/addWeeks";
import addYears from "date-fns/addYears";
import startOfDay from "date-fns/startOfDay";
import startOfHour from "date-fns/startOfHour";
import startOfMonth from "date-fns/startOfMonth";
import startOfQuarter from "date-fns/startOfQuarter";
import startOfWeek from "date-fns/startOfWeek";
import startOfYear from "date-fns/startOfYear";
import subDays from "date-fns/subDays";
import subHours from "date-fns/subHours";
import subMonths from "date-fns/subMonths";
import subWeeks from "date-fns/subWeeks";
import subYears from "date-fns/subYears";

import { TaskOrEmpty, ViewMode } from "../types/public-types";
import { getDatesDiff } from "./get-dates-diff";


//
//Testing function, date-fns does not suport halfyear
const startOfHalfYear = (date: Date | number): Date => {
  const d = new Date(date);
  const startMonth = d.getMonth() < 6 ? 0 : 6;
  return new Date(d.getFullYear(), startMonth, 1);
}

export const ganttDateRange = (
  tasks: readonly TaskOrEmpty[],
  viewMode: ViewMode,
  preStepsCount: number,
  fixedCalendar?: {
    startDate: Date;
    endDate: Date;
  }
): [Date, Date, number] => {
  if (fixedCalendar) {
    const rawStartDate = new Date(fixedCalendar.startDate);
    const rawEndDate = new Date(fixedCalendar.endDate);

    if (!isNaN(rawStartDate.getTime()) && !isNaN(rawEndDate.getTime())) {
      const fixedStartDate =
        rawStartDate <= rawEndDate ? rawStartDate : rawEndDate;
      const fixedEndDate = rawStartDate <= rawEndDate ? rawEndDate : rawStartDate;

      let newStartDate: Date;
      let newEndDate: Date;

      switch (viewMode) {
        case ViewMode.Year:
          newStartDate = startOfYear(fixedStartDate);
          newEndDate = startOfYear(addYears(fixedEndDate, 1));
          break;
        case ViewMode.HalfYear:
          newStartDate = startOfHalfYear(fixedStartDate);
          newEndDate = startOfHalfYear(addMonths(fixedEndDate, 6));
          break;
        case ViewMode.QuarterYear:
          newStartDate = startOfQuarter(fixedStartDate);
          newEndDate = startOfQuarter(addMonths(fixedEndDate, 3));
          break;
        case ViewMode.Month:
          newStartDate = startOfMonth(fixedStartDate);
          newEndDate = startOfMonth(addMonths(fixedEndDate, 1));
          break;
        case ViewMode.Week:
          newStartDate = startOfWeek(fixedStartDate);
          newEndDate = addWeeks(startOfWeek(fixedEndDate), 1);
          break;
        case ViewMode.TwoDays:
          newStartDate = startOfDay(fixedStartDate);
          newEndDate = addDays(startOfDay(fixedEndDate), 1);
          break;
        case ViewMode.Day:
          newStartDate = startOfDay(fixedStartDate);
          newEndDate = addDays(startOfDay(fixedEndDate), 1);
          break;
        case ViewMode.QuarterDay:
          newStartDate = startOfDay(fixedStartDate);
          newEndDate = addDays(startOfDay(fixedEndDate), 1);
          break;
        case ViewMode.HalfDay:
          newStartDate = startOfDay(fixedStartDate);
          newEndDate = addDays(startOfDay(fixedEndDate), 1);
          break;
        case ViewMode.Hour:
          newStartDate = startOfHour(fixedStartDate);
          newEndDate = addHours(startOfHour(fixedEndDate), 1);
          break;
      }

      return [
        newStartDate,
        newStartDate,
        getDatesDiff(newEndDate, newStartDate, viewMode),
      ];
    }
  }

  let minTaskDate: Date | null = null;
  let maxTaskDate: Date | null = null;

  for (const task of tasks) {
    if (task.type !== "empty" && task.type !== "user") {
      if (!minTaskDate || task.start < minTaskDate) {
        minTaskDate = task.start;
      }

      if (!maxTaskDate || task.end > maxTaskDate) {
        maxTaskDate = task.end;
      }
    }
  }

  if (!minTaskDate || !maxTaskDate) {
    return [new Date(), new Date(), 2];
  }

  let newStartDate: Date | null = null;
  let newEndDate: Date | null = null;

  switch (viewMode) {
        case ViewMode.Year:
            newStartDate = startOfYear(
        subYears(minTaskDate, preStepsCount)
      );

      newEndDate = startOfYear(
        addYears(maxTaskDate, 1)
      );
      break;
        case ViewMode.HalfYear:
          newStartDate = startOfHalfYear(
        subMonths(minTaskDate, preStepsCount * 6)
      );

      newEndDate = startOfHalfYear(
        addMonths(maxTaskDate, 6)
      );
      break;
        case ViewMode.QuarterYear:
          newStartDate = startOfQuarter(
        subMonths(minTaskDate, preStepsCount * 3)
      );

      newEndDate = startOfQuarter(
        addMonths(maxTaskDate, 3)
      );
      break;
        case ViewMode.Month:
      newStartDate = startOfMonth(
        subMonths(minTaskDate, preStepsCount)
      );

      newEndDate = startOfMonth(
        addMonths(maxTaskDate, 1)
      );
      break;
    case ViewMode.Week:
      newStartDate = startOfWeek(minTaskDate);
      newStartDate = subWeeks(newStartDate, preStepsCount);
      newEndDate = startOfDay(maxTaskDate);
      newEndDate = addMonths(newEndDate, 1.5);
      break;
    case ViewMode.TwoDays:
      newStartDate = startOfDay(minTaskDate);
      newStartDate = subDays(newStartDate, preStepsCount);
      newEndDate = startOfDay(maxTaskDate);
      newEndDate = addDays(newEndDate, 19);
      break;
    case ViewMode.Day:
      newStartDate = startOfDay(minTaskDate);
      newStartDate = subDays(newStartDate, preStepsCount);
      newEndDate = startOfDay(maxTaskDate);
      newEndDate = addDays(newEndDate, 30);
      break;
    case ViewMode.QuarterDay:
      newStartDate = startOfDay(minTaskDate);
      newStartDate = subHours(newStartDate, preStepsCount * 6);
      newEndDate = startOfDay(maxTaskDate);
      newEndDate = addHours(newEndDate, 66); // 24(1 day)*3 - 6
      break;
    case ViewMode.HalfDay:
      newStartDate = startOfDay(minTaskDate);
      newStartDate = subHours(newStartDate, preStepsCount * 12);
      newEndDate = startOfDay(maxTaskDate);
      newEndDate = addHours(newEndDate, 108); // 24(1 day)*5 - 12
      break;
    case ViewMode.Hour:
      newStartDate = startOfHour(minTaskDate);
      newStartDate = subHours(newStartDate, preStepsCount);
      newEndDate = startOfDay(maxTaskDate);
      newEndDate = addDays(newEndDate, 1);
      break;
  }

  return [
    newStartDate,
    minTaskDate,
    getDatesDiff(newEndDate, newStartDate, viewMode),
  ];
};

export const getWeekNumberISO8601 = (date: Date) => {
  const tmpDate = new Date(date.valueOf());
  const dayNumber = (tmpDate.getDay() + 6) % 7;
  tmpDate.setDate(tmpDate.getDate() - dayNumber + 3);
  const firstThursday = tmpDate.valueOf();
  tmpDate.setMonth(0, 1);
  if (tmpDate.getDay() !== 4) {
    tmpDate.setMonth(0, 1 + ((4 - tmpDate.getDay() + 7) % 7));
  }
  const weekNumber = (
    1 + Math.ceil((firstThursday - tmpDate.valueOf()) / 604800000)
  ).toString();

  if (weekNumber.length === 1) {
    return `0${weekNumber}`;
  } else {
    return weekNumber;
  }
};

export const getDaysInMonth = (month: number, year: number) => {
  return new Date(year, month + 1, 0).getDate();
};
