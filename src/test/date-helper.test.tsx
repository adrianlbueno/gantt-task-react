import addDays from 'date-fns/addDays';
import addMonths from 'date-fns/addMonths';

import {
  ganttDateRange,
  getWeekNumberISO8601,
} from "../helpers/date-helper";
import { ViewMode } from "../types/public-types";

describe("add to date", () => {
  test("add month", () => {
    expect(addMonths(new Date(2020, 0, 1), 40)).toEqual(
      new Date(2023, 4, 1)
    );
  });

  test("add day", () => {
    expect(addDays(new Date(2020, 0, 1), 40)).toEqual(
      new Date(2020, 1, 10)
    );
  });
});

test("get week number", () => {
  expect(getWeekNumberISO8601(new Date(2019, 11, 31))).toEqual("01");
  expect(getWeekNumberISO8601(new Date(2021, 0, 1))).toEqual("53");
  expect(getWeekNumberISO8601(new Date(2020, 6, 20))).toEqual("30");
});

describe("ganttDateRange with fixedCalendar", () => {
  const fixedCalendar = {
    startDate: new Date(2024, 0, 1),
    endDate: new Date(2024, 11, 31),
  };

  test("month renders January to December 2024 only", () => {
    const [startDate, , datesLength] = ganttDateRange(
      [],
      ViewMode.Month,
      1,
      fixedCalendar
    );

    expect(startDate).toEqual(new Date(2024, 0, 1));
    expect(datesLength).toEqual(12);
  });

  test("quarter year renders Q1 to Q4 2024 only", () => {
    const [startDate, , datesLength] = ganttDateRange(
      [],
      ViewMode.QuarterYear,
      1,
      fixedCalendar
    );

    expect(startDate).toEqual(new Date(2024, 0, 1));
    expect(datesLength).toEqual(4);
  });

  test("half year renders H1 and H2 2024 only", () => {
    const [startDate, , datesLength] = ganttDateRange(
      [],
      ViewMode.HalfYear,
      1,
      fixedCalendar
    );

    expect(startDate).toEqual(new Date(2024, 0, 1));
    expect(datesLength).toEqual(2);
  });

  test("year renders only 2024", () => {
    const [startDate, , datesLength] = ganttDateRange(
      [],
      ViewMode.Year,
      1,
      fixedCalendar
    );

    expect(startDate).toEqual(new Date(2024, 0, 1));
    expect(datesLength).toEqual(1);
  });

  test("week includes only weeks intersecting the range", () => {
    const [startDate, , datesLength] = ganttDateRange(
      [],
      ViewMode.Week,
      3,
      fixedCalendar
    );

    expect(startDate).toEqual(new Date(2023, 11, 31));
    expect(datesLength).toEqual(53);
  });

  test("2025-2026 fixed range has expected columns across view modes", () => {
    const fixedCalendar2025to2026 = {
      startDate: new Date(2025, 0, 1),
      endDate: new Date(2026, 11, 31),
    };

    const [, , yearLength] = ganttDateRange(
      [],
      ViewMode.Year,
      1,
      fixedCalendar2025to2026
    );

    const [, , halfYearLength] = ganttDateRange(
      [],
      ViewMode.HalfYear,
      1,
      fixedCalendar2025to2026
    );

    const [, , quarterYearLength] = ganttDateRange(
      [],
      ViewMode.QuarterYear,
      1,
      fixedCalendar2025to2026
    );

    const [, , monthLength] = ganttDateRange(
      [],
      ViewMode.Month,
      1,
      fixedCalendar2025to2026
    );

    const [, , weekLength] = ganttDateRange(
      [],
      ViewMode.Week,
      1,
      fixedCalendar2025to2026
    );

    expect(yearLength).toEqual(2);
    expect(halfYearLength).toEqual(4);
    expect(quarterYearLength).toEqual(8);
    expect(monthLength).toEqual(24);
    expect(weekLength).toEqual(105);
  });

  test("2026-2027 fixed range includes last HalfYear, QuarterYear and Month", () => {
    const fixedCalendar2026to2027 = {
      startDate: new Date(2026, 0, 1),
      endDate: new Date(2027, 11, 31),
    };

    const [, , halfYearLength] = ganttDateRange(
      [],
      ViewMode.HalfYear,
      1,
      fixedCalendar2026to2027
    );

    const [, , quarterYearLength] = ganttDateRange(
      [],
      ViewMode.QuarterYear,
      1,
      fixedCalendar2026to2027
    );

    const [, , monthLength] = ganttDateRange(
      [],
      ViewMode.Month,
      1,
      fixedCalendar2026to2027
    );

    expect(halfYearLength).toEqual(4);
    expect(quarterYearLength).toEqual(8);
    expect(monthLength).toEqual(24);
  });
});
