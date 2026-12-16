import React, { Component } from 'react';
import { withRouter } from 'react-router';
import cx from 'classnames';
import styled from 'styled-components';
import NewRecord from 'src/pages/worksheet/common/newRecord';
import './index.less';

const ScaleButton = styled.div`
  position: absolute;
  z-index: 2;
  right: 4px;
  top: 24px;
  cursor: pointer;
  font-size: 20px;
  line-height: 40px;
  width: 40px;
  text-align: center;
  color: #9e9e9e;
  > span {
    line-height: 1.4em;
  }
  &:hover {
    color: #2196f3;
  }
`;

@withRouter
export default class NewRecordLand extends Component {
  constructor(props) {
    super(props);
    // 复用原来企信的isPublicApp，用来限制预览模式下的操作
    window.isPublicApp = true;
    window.previewMode = 'desktop';
    window.subListSheetConfig = window.safeParse(localStorage.getItem('PREVIEW_SUB_LIST_SHEETCONFIG'));
    this.state = {
      isLarge: localStorage.getItem('NEW_RECORD_IS_LARGE') === 'true',
      pageProps: window.safeParse(localStorage.getItem('PREVIEW_PAGE_PROPS')),
    };
  }
  render() {
    const { isLarge, pageProps } = this.state;
    return (
      <div className={cx('newRecordPreview')} style={isLarge ? { width: 'calc(100% - 64px)', maxWidth: '1200px' } : {}}>
        <ScaleButton
          onClick={() => {
            safeLocalStorageSetItem('NEW_RECORD_IS_LARGE', !isLarge);
            this.setState({ isLarge: !isLarge });
          }}
        >
          <span data-tip={isLarge ? _l('缩小') : _l('放大')}>
            <i className={`icon icon-${isLarge ? 'worksheet_narrow' : 'worksheet_enlarge'}`}></i>
          </span>
        </ScaleButton>
        <div className="newRecordCon">
          <NewRecord showFillNext needCache={false} notDialog className="flexColumn" addType={1} visible {...pageProps} />
        </div>
      </div>
    );
  }
}
