import React, { Component } from 'react';
import { Descriptions, Button, message, Spin } from 'antd';
import axios from 'axios';

const BRIDGE_URL = `http://127.0.0.1:8883`;
const BRIDGE_TOKEN = new URLSearchParams(window.location.search).get('qxerp_bridge_token');
const authHeader = BRIDGE_TOKEN ? { Authorization: `Bearer ${BRIDGE_TOKEN}` } : {};

export default class Settings extends Component {
    constructor(props) {
        super(props);
        this.state = { loading: true, config: null };
    }

    componentDidMount() {
        this.fetchConfig();
    }

    fetchConfig = async () => {
        try {
            const res = await axios.get('/api/admin/config', { headers: authHeader });
            this.setState({ config: res.data.data, loading: false });
        } catch (e) {
            this.setState({ loading: false });
        }
    };

    openDataDir = () => {
        axios.post(`${BRIDGE_URL}/action/open-data-dir`, {}, { headers: authHeader })
            .then(() => message.success('Opened data directory'))
            .catch(() => message.error('Failed to open data directory'));
    };

    openLogs = () => {
        axios.post(`${BRIDGE_URL}/action/open-logs`, {}, { headers: authHeader })
            .then(() => message.success('Opened logs directory'))
            .catch(() => message.error('Failed to open logs directory'));
    };

    render() {
        const { loading, config } = this.state;
        if (loading) return <Spin size="large" />;
        if (!config) return <p>Failed to load configuration.</p>;
        return (
            <div className="Settings">
                <h1>Settings</h1>
                <p style={{ color: '#999' }}>
                    Most changes require restarting the Qixin server. Safe changes
                    (admin password) apply immediately.
                </p>
                <Descriptions bordered column={1}>
                    <Descriptions.Item label="Server address">{config.serverAddr}</Descriptions.Item>
                    <Descriptions.Item label="Data directory">{config.dataDir}</Descriptions.Item>
                    <Descriptions.Item label="License edition">{config.license.edition}</Descriptions.Item>
                    <Descriptions.Item label="License expires">{config.license.expiresAt}</Descriptions.Item>
                </Descriptions>
                <div style={{ marginTop: 24 }}>
                    <Button onClick={this.openDataDir} style={{ marginRight: 8 }}>
                        Open data directory
                    </Button>
                    <Button onClick={this.openLogs}>Open logs</Button>
                </div>
            </div>
        );
    }
}
