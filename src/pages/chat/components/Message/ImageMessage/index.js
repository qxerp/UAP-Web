import React, { Component } from 'react';
import cx from 'classnames';
import './index.less';
import * as utils from '../../../utils/';
import { handleMessageFilePreview } from '../MessageToolbar';
import previewAttachments from 'src/components/previewAttachments/previewAttachments';
import LoadDiv from 'ming-ui/components/LoadDiv';
import { normalizeChatFile } from '../../../utils/attachments';

export default class ImageMessage extends Component {
  constructor(props) {
    super(props);
    this.state = {
      loading: false,
      previewUrl: '',
      failed: false,
    };
  }
  componentDidMount() {
    const { session, message } = this.props;
    const files = normalizeChatFile(message.msg.files);
    this._isMounted = true;
    if (!files.url) {
      this.setState({ failed: true });
      return;
    }
    const bigImg = parseInt(files.size / 1024 / 1024) >= 20;
    const previewUrl = message.kcFile
      ? files.url
      : bigImg
      ? files.url
      : `${files.url}${files.url.indexOf('?') >= 0 ? '&' : '?'}imageView2/2/w/200/q/100`;
    this.handleLoadImage(previewUrl).then(result => {
      if (!this._isMounted) {
        return;
      }
      this.setState(
        {
          loading: true,
          previewUrl,
        },
        () => {
          utils.scrollEnd(session.id);
        },
      );
    }, () => {
      if (this._isMounted) this.setState({ failed: true });
    });
  }
  componentWillUnmount() {
    this._isMounted = false;
  }
  handleLoadImage(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
  }
  handleMessageFilePreview() {
    const { message } = this.props;
    const { files } = message.msg;
    if (files.isEmotion) {
      return;
    } else if (message.kcFile) {
      previewAttachments(
        {
          attachments: [message.kcFile],
          callFrom: 'kc',
          hideFunctions: ['editFileName'],
        },
        {},
      );
    } else {
      handleMessageFilePreview.call(this);
    }
  }
  render() {
    const { loading, previewUrl, failed } = this.state;
    const { message } = this.props;
    const files = normalizeChatFile(message.msg.files);
    if (failed) return <div className="Message-image">{_l('加载失败')}</div>;
    return (
      <div
        className={cx('Message-image', { 'Message-emotion-image': files.isEmotion, 'Message-image-loading': !loading })}
        onClick={this.handleMessageFilePreview.bind(this)}
      >
        {loading && message.kcFile ? (
          <div className="Message-image-kcIcon tip-top" data-tip={_l('来自知识中心')}>
            <i className="icon icon-knowledge1" />
          </div>
        ) : undefined}
        {loading ? (
          <img className={cx('Message-image-layer', { emotion: files.isEmotion })} src={previewUrl} alt={files.name} />
        ) : (
          <LoadDiv size="small" />
        )}
      </div>
    );
  }
}
