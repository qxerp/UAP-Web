import React, { Component } from 'react';
import { Spin, message, Row, Col, Button } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import axios from 'axios';
import StatusCard from './components/StatusCard';

const POLL_INTERVAL_MS = 5000;
const BRIDGE_URL = 'http://127.0.0.1:8883';

const getAuthHeader = () => {
    const token = new URLSearchParams(window.location.search).get('qxerp_bridge_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
};

const SERVICE_NAMES = ['mongod', 'redis', 'nginx'];

export default class Dashboard extends Component {
    constructor(props) {
        super(props);
        this.state = {
            loading: true,
            health: null,
            lastUpdated: null,
        };
    }

    componentDidMount() {
        this.fetchHealth();
        this.timer = setInterval(this.fetchHealth, POLL_INTERVAL_MS);
    }

    componentWillUnmount() {
        if (this.timer) clearInterval(this.timer);
    }

    fetchHealth = () => {
        axios
            .get(`${BRIDGE_URL}/health`, { headers: getAuthHeader() })
            .then(res => {
                this.setState({
                    health: res.data,
                    loading: false,
                    lastUpdated: new Date(),
                });
            })
            .catch(() => {
                this.setState({ loading: false, health: null });
            });
    };

    restartService = name => {
        axios
            .post(`${BRIDGE_URL}/action/restart-service`, { name }, { headers: getAuthHeader() })
            .then(() => {
                message.success(`${name} restart requested`);
                setTimeout(this.fetchHealth, 2000);
            })
            .catch(() => message.error(`Failed to restart ${name}`));
    };

    render() {
        const { health, loading, lastUpdated } = this.state;
        return (
            <div className="Dashboard">
                <div className="Dashboard__header">
                    <h1>Middleware Status</h1>
                    <div>
                        {lastUpdated && (
                            <span className="Dashboard__last-updated">
                                Last updated: {lastUpdated.toLocaleTimeString()}
                            </span>
                        )}
                        <Button
                            icon={<ReloadOutlined />}
                            onClick={this.fetchHealth}
                            style={{ marginLeft: 12 }}
                        >
                            Refresh
                        </Button>
                    </div>
                </div>
                {loading && !health ? (
                    <Spin size="large" />
                ) : (
                    <Row gutter={16}>
                        {SERVICE_NAMES.map(name => (
                            <Col key={name}>
                                <StatusCard
                                    name={name}
                                    ok={health && health[name] === true}
                                    detail={
                                        health && health[name] === true
                                            ? 'running'
                                            : 'not reachable'
                                    }
                                    onRestart={() => this.restartService(name)}
                                />
                            </Col>
                        ))}
                    </Row>
                )}
            </div>
        );
    }
}
