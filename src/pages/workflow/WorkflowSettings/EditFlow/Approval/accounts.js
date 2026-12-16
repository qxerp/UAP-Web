export const approvalAccounts = value => (Array.isArray(value) ? value.filter(account => account && typeof account === 'object') : []);
