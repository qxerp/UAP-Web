import React, { Component } from 'react';
import MobileNewRecord from 'worksheet/common/newRecord/MobileNewRecord';
import functionWrap from 'ming-ui/components/FunctionWrap';

export default class AddRecord extends Component {
  constructor(props) {
    super(props);
    // 复用原来企信的isPublicApp，用来限制预览模式下的操作
    window.isPublicApp = true;
    window.previewMode = 'mobile';
    window.subListSheetConfig = window.safeParse(localStorage.getItem('PREVIEW_SUB_LIST_SHEETCONFIG'));
    this.state = {
      pageProps: window.safeParse(localStorage.getItem('PREVIEW_PAGE_PROPS')),
    };
  }
  render() {
    const { pageProps } = this.state;

    return (
      <div className="h100" style={{ backgroundColor: '#fff' }}>
        <div className="h100 pTop20">
          <MobileNewRecord
            addType={2}
            needCache={false}
            notDialog={true}
            {...pageProps}
          />
        </div>
      </div>
    );
  }
}

export const openAddRecord = props => functionWrap(MobileNewRecord, { ...props, closeFnName: 'hideNewRecord' });
