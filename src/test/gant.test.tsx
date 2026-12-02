import React from "react";
import { createRoot } from 'react-dom/client';
import { Gantt } from "../index";
import { ViewMode } from "../types/public-types";

describe("gantt", () => {
  it("renders without crashing", () => {
    const container = document.createElement('div');
    const root = createRoot(container);
    root.render(<Gantt
      tasks={[
        {
          start: new Date(2020, 0, 1),
          end: new Date(2020, 2, 2),
          name: "Redesign website",
          id: "Task 0",
          progress: 45,
          type: "task",
        },
      ]}
    />);
  });

  it("renders fixed calendar without tasks", () => {
    const container = document.createElement('div');
    const root = createRoot(container);
    root.render(
      <Gantt
        tasks={[]}
        viewMode={ViewMode.Month}
        fixedCalendar={{
          startDate: new Date(2024, 0, 1),
          endDate: new Date(2024, 11, 31),
        }}
      />
    );
  });
});
