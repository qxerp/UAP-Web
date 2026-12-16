import { render, screen } from '@testing-library/react';
import StatusCard from '../components/StatusCard';

describe('StatusCard', () => {
    it('renders name and detail when ok', () => {
        render(<StatusCard name="mongod" ok={true} detail="5.0.14" onRestart={() => {}} />);
        expect(screen.getByText('mongod')).toBeTruthy();
        expect(screen.getByText('5.0.14')).toBeTruthy();
    });

    it('renders name and detail when down', () => {
        render(<StatusCard name="redis" ok={false} detail="not reachable" onRestart={() => {}} />);
        expect(screen.getByText('redis')).toBeTruthy();
        expect(screen.getByText('not reachable')).toBeTruthy();
    });
});
