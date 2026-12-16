// Calculated/display controls can be value sources, but cannot be assigned directly.
export const isWritableAssignmentTarget = control =>
  ![20, 21, 22, 25, 30, 31, 32, 33, 37, 38, 45, 47, 51, 53].includes(Number(control.type));
