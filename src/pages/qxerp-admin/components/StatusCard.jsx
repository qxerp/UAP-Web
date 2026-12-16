import React, { Component } from 'react';
import { Card, Button, Tag } from 'antd';
import './StatusCard.less';

export default class StatusCard extends Component {
    render() {
        const { name, ok, detail, onRestart } = this.props;
        const color = ok ? 'green' : 'red';
        const label = ok ? 'OK' : 'DOWN';
        const cardClass = ok ? 'StatusCard StatusCard--ok' : 'StatusCard StatusCard--down';

        return (
            <Card className={cardClass} title={name} extra={<Tag color={color}>{label}</Tag>}>
                <div className="StatusCard__detail">{detail}</div>
                {onRestart && (
                    <Button
                        type="primary"
                        danger={!ok}
                        onClick={onRestart}
                        className="StatusCard__restart"
                    >
                        Restart
                    </Button>
                )}
            </Card>
        );
    }
}
