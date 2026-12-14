export function isContractTemplateTitle(title: string): boolean {
  return /合同|协议|\b(?:contracts?|agreements?)\b/i.test(title)
    && /模板|\btemplate\b/i.test(title);
}

export function contractTitleFromTemplate(title: string): string {
  return title.trim().replace(/\s*[-–—:：]?\s*(?:模板|\btemplate)$/i, '').trim().slice(0, 120);
}

export const employeeDetails = ['employeeName','school','major','year','studentId','identity','phone','email','emergencyContact'] as const;
export const payoutFields = ['bank','accountName','accountNumber'] as const;
export type EmployeeDetails = Record<typeof employeeDetails[number], string>;
export type EmployeePayout = Record<typeof payoutFields[number], string>;
export type EmployeeProfile = EmployeeDetails & EmployeePayout;
export type ProfileRecord = {
  version: number;
  fields: EmployeeProfile;
  pending: EmployeePayout | null;
  rejected: boolean;
};
