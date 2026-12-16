export { ControlType, ControlTypeLabels, getControlTypeLabel } from './control-type';

export interface ControlConfig {
  controlId: string;
  controlName: string;
  type: number;
  required: boolean;
  unique: boolean;
  advancedSetting: Record<string, unknown>;
}

export interface ControlValue {
  controlId: string;
  value: unknown;
}

export interface ValidationResult {
  isValid: boolean;
  errorType?: string;
  errorMessage?: string;
}
