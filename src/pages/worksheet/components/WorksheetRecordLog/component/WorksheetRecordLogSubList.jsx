import React, { useState } from 'react';
import { Dialog } from 'ming-ui';
import { browserIsMobile } from 'src/util';
import cx from 'classnames';
import '../WorksheetRecordLogValue.less';
import WorksheetRecordLogSubTable from './WorksheetRecordLogSubTable';
import { diffSubtableAudit } from './subtableAudit';

function WorksheetRecordLogSubList(props) {
  const { prop, control } = props;
  const { newValue, oldValue, name } = prop;
  const isMobile = browserIsMobile();
  const [dialog, setDialog] = useState(false);
  const showControls = control && control.showControls;
  const canShowDetails = control && control.dataSource && Array.isArray(showControls) && showControls.length > 0;

  if (!canShowDetails) {
    return (
      <div className="worksheetRecordLogSubList">
        <p className="worksheetRecordLogSubListItem">{_l('子表字段配置不可用，无法查看变更明细')}</p>
      </div>
    );
  }

  const listCount = diffSubtableAudit(oldValue, newValue, showControls);

  const getSummary = () => {
    const empty = !listCount.add.length && !listCount.update.length && !listCount.remove.length;

    return (
      <React.Fragment>
        {listCount.add.length !== 0 && (
          <p className="worksheetRecordLogSubListItem">{_l('新增了%0条', listCount.add.length)}</p>
        )}
        {listCount.update.length !== 0 && (
          <p className="worksheetRecordLogSubListItem">{_l('更新了%0条', listCount.update.length)}</p>
        )}
        {listCount.remove.length !== 0 && (
          <p className="worksheetRecordLogSubListItem">{_l('移除了%0条', listCount.remove.length)}</p>
        )}
        {empty && <p className="worksheetRecordLogSubListItem">{_l('子表内容未变化')}</p>}
      </React.Fragment>
    );
  };

  return (
    <div className="worksheetRecordLogSubList">
      {getSummary()}
      <span className={cx('WorksheetRecordLogOpen', { hideEle: isMobile })} onClick={() => setDialog(true)}>
        {_l('查看详情')}
      </span>
      <Dialog
        className="worksheetRecordLogSubDialog"
        style={{ width: '90%', height: '90%', minHeight: '90%', maxWidth: '1600px' }}
        visible={dialog}
        onCancel={() => setDialog(false)}
      >
        <h3 className="tableTitle">{name}</h3>
        {dialog && <WorksheetRecordLogSubTable {...props} />}
      </Dialog>
    </div>
  );
}

export default WorksheetRecordLogSubList;
