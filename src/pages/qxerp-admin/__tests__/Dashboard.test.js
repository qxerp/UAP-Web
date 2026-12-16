import { render, screen } from '@testing-library/react';
import Dashboard from '../Dashboard';

// Mock the axios helper used in pd-openweb.
jest.mock('axios', () => ({
    __esModule: true,
    default: {
        get: jest.fn(() => Promise.resolve({ data: { mongod: true, redis: false, nginx: true } })),
        post: jest.fn(() => Promise.resolve({ data: { ok: true } })),
    },
}));

describe('Dashboard', () => {
    it('renders the header', () => {
        render(<Dashboard />);
        expect(screen.getByText(/Middleware Status/i)).toBeTruthy();
    });
});
