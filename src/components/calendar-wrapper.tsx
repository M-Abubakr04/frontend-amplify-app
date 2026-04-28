"use client";

import React from "react";
import FullCalendar from "@fullcalendar/react";
import type { CalendarOptions } from "@fullcalendar/core";

const CalendarWrapper = React.forwardRef<FullCalendar, CalendarOptions>(
  (props, ref) => <FullCalendar ref={ref} {...props} />,
);
CalendarWrapper.displayName = "CalendarWrapper";

export default CalendarWrapper;
