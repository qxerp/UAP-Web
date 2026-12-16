import React from 'react';

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// Older reports and new editor previews can omit optional configuration blocks.
// Normalize only the render copy, preserving stored settings and business data.
export function normalizeChartReportData(reportData) {
  const data = isObject(reportData) ? reportData : {};
  const displaySetup = isObject(data.displaySetup) ? data.displaySetup : {};
  return {
    ...data,
    style: isObject(data.style) ? data.style : {},
    displaySetup: {
      ...displaySetup,
      xdisplay: isObject(displaySetup.xdisplay) ? displaySetup.xdisplay : {},
      ydisplay: isObject(displaySetup.ydisplay) ? displaySetup.ydisplay : {},
    },
  };
}

export function withChartConfigDefaults(Component) {
  return function ChartWithConfigDefaults(props) {
    return React.createElement(Component, { ...props, reportData: normalizeChartReportData(props.reportData) });
  };
}
