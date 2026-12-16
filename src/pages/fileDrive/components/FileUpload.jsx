import React, { Component } from 'react';
import { Dialog } from 'ming-ui';
import ajax from 'src/api/fileDrive';

export default class FileUpload extends Component {
  constructor(props) {
    super(props);
    this.state = {
      uploading: false,
      url: '',
      mode: 'local', // local | url
    };
  }

  handleFileSelect = e => {
    const file = e.target.files[0];
    if (!file) return;
    this.setState({ uploading: true });

    const formData = new FormData();
    formData.append('file', file);
    if (this.props.folderId) {
      formData.append('folderId', this.props.folderId);
    }

    ajax.localUpload(formData).then(res => {
      this.setState({ uploading: false });
      const fileId = (res && (res.fileId || (res.data && res.data.fileId))) || '';
      if (this.props.onComplete) {
        this.props.onComplete(fileId);
      }
    }).catch(() => {
      this.setState({ uploading: false });
    });
  };

  handleURLUpload = () => {
    const { url } = this.state;
    if (!url) return;
    this.setState({ uploading: true });
    ajax.uploadByURL({
      url,
      folderId: this.props.folderId || '',
    }).then(res => {
      this.setState({ uploading: false, url: '' });
      const fileId = (res && (res.fileId || (res.data && res.data.fileId))) || '';
      if (this.props.onComplete) {
        this.props.onComplete(fileId);
      }
    }).catch(() => {
      this.setState({ uploading: false });
    });
  };

  render() {
    const { onClose } = this.props;
    const { uploading, url, mode } = this.state;

    return (
      <Dialog visible onCancel={onClose} title={_l('上传文件')} width={480}>
        <div className="fileUploadDialog">
          <div className="fileUploadTabs flexRow">
            <span
              className={mode === 'local' ? 'fileUploadTab active' : 'fileUploadTab'}
              onClick={() => this.setState({ mode: 'local' })}
            >
              {_l('本地上传')}
            </span>
            <span
              className={mode === 'url' ? 'fileUploadTab active' : 'fileUploadTab'}
              onClick={() => this.setState({ mode: 'url' })}
            >
              {_l('URL上传')}
            </span>
          </div>

          {mode === 'local' && (
            <div className="fileUploadLocal">
              <input
                type="file"
                id="fileUploadInput"
                style={{ display: 'none' }}
                onChange={this.handleFileSelect}
              />
              <label htmlFor="fileUploadInput" className="fileUploadBtn ThemeBGColor3 ThemeHoverBGColor2">
                {uploading ? _l('上传中...') : _l('选择文件')}
              </label>
            </div>
          )}

          {mode === 'url' && (
            <div className="fileUploadUrlBox">
              <input
                className="ThemeBorderColor3"
                type="text"
                placeholder={_l('输入文件URL...')}
                value={url}
                onChange={e => this.setState({ url: e.target.value })}
              />
              <span
                className="fileUploadBtn ThemeBGColor3 ThemeHoverBGColor2"
                onClick={this.handleURLUpload}
              >
                {uploading ? _l('上传中...') : _l('上传')}
              </span>
            </div>
          )}

          <div className="fileUploadFooter">
            <span className="Gray_9e Font12">{_l('支持拖拽上传或点击选择文件')}</span>
          </div>
        </div>
      </Dialog>
    );
  }
}
