import React, { Component } from 'react';
import { Empty } from 'antd';
import './ComingSoon.less';

export default class ComingSoon extends Component {
    render() {
        const { feature, message } = this.props;
        return (
            <div className="ComingSoon">
                <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={
                        <div>
                            <h2>{feature || 'Coming soon'}</h2>
                            <p>
                                {message ||
                                    'This feature is not yet available in the free edition.'}
                            </p>
                        </div>
                    }
                />
            </div>
        );
    }
}
