import React, { Component } from 'react';
import { Descriptions } from 'antd';

export default class About extends Component {
    render() {
        const buildHash = process.env.QXERP_BUILD_HASH || 'dev';
        const buildTime = process.env.QXERP_BUILD_TIME || 'dev';
        return (
            <div className="About">
                <h1>{_l('About 企信云免费版')}</h1>
                <Descriptions bordered column={1}>
                    <Descriptions.Item label="Version">0.6.0</Descriptions.Item>
                    <Descriptions.Item label="Edition">Community (Free)</Descriptions.Item>
                    <Descriptions.Item label="Build hash">{buildHash}</Descriptions.Item>
                    <Descriptions.Item label="Build time">{buildTime}</Descriptions.Item>
                    <Descriptions.Item label="Server">
                        <a href="http://127.0.0.1:7070" target="_blank" rel="noreferrer">
                            http://127.0.0.1:7070
                        </a>
                    </Descriptions.Item>
                </Descriptions>
                <h2 style={{ marginTop: 24 }}>Third-party notices</h2>
                <p>
                    This product includes software developed by third parties. See{' '}
                    <a href="THIRD-PARTY-NOTICES.txt" target="_blank" rel="noreferrer">
                        THIRD-PARTY-NOTICES.txt
                    </a>{' '}
                    in the install directory for the full list.
                </p>
            </div>
        );
    }
}
