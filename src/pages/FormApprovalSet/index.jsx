import React, { Fragment, useState, useEffect } from 'react';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import DocumentTitle from 'react-document-title';
import { navigateToApp } from 'src/pages/widgetConfig/util/data';
import worksheetAjax from 'src/api/worksheet';
import { Button } from 'ming-ui';
import Header from 'src/components/worksheetConfigHeader';
import ErrorState from 'src/components/errorPage/errorState';
import EditApproval from 'src/pages/workflow/WorkflowSettings/EditFlow';
import DrawerHistory from 'src/pages/workflow/WorkflowSettings/History/Drawer';
import Actions from 'src/pages/workflow/WorkflowSettings/Header/Actions';

import { getFlowInfo, getProcessById } from 'src/pages/workflow/redux/actions';
import processVersion from 'src/pages/workflow/api/processVersion';
import api from 'src/pages/workflow/api/process';
import appManagement from 'src/api/appManagement';

import './index.less';
import _ from 'lodash';

function FormApprovalSet(props) {
  const { match = { params: {} }, dispatch, flowInfo } = props;
  const { worksheetId } = match.params;
  const [worksheetInfo, setworksheetInfo] = useState({});
  const [noAuth, setNoAuth] = useState(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const { name, approvalId, appId } = worksheetInfo;
  const companyId =
    worksheetInfo.projectId ||
    worksheetInfo.companyId ||
    localStorage.getItem('currentProjectId') ||
    _.get(md, 'global.Account.projects[0].projectId', '');
  useEffect(() => {
    worksheetAjax.getWorksheetInfo({ worksheetId, getTemplate: true, getViews: true }).then(info => {
      if (info.approvalId) {
        setworksheetInfo(info);
        processVersion.getProcessRole({ relationId: info.approvalId }).then(result => {
          if (result) {
            dispatch(getFlowInfo(info.approvalId));
            dispatch(getProcessById(info.approvalId));
          } else {
            setNoAuth(true);
          }
        });
      } else {
        setworksheetInfo(info);
      }
    });
  }, []);
  const isloading = _.isEmpty(worksheetInfo) || (worksheetInfo.approvalId && worksheetInfo.approvalId !== flowInfo.id);
  let requestPending = false;
  const historyProps = { showHistoryDrawer: showHistoryDrawer, closeDrawer: () => setShowHistoryDrawer(false) };
  return (
    <div className="formApprovalSet workflowSettings flexColumn h100">
      <Header worksheetId={worksheetId} worksheetName={name} onBack={() => navigateToApp(worksheetId)}>
        <div className="formApprovalHeaderActions">
          <Button size={'mdnormal'} className="closeConfigPage" onClick={() => navigateToApp(worksheetId)}>
            {_l('关闭')}
          </Button>
          {!isloading && !noAuth && approvalId && !_.isEmpty(flowInfo) && (
            <Button size={'mdnormal'} className="closeConfigPage" onClick={() => setShowHistoryDrawer(true)}>
              {_l('历史')}
            </Button>
          )}
          {!isloading && !noAuth && approvalId && !_.isEmpty(flowInfo) && (
            <Actions
              worksheetInfo={worksheetInfo}
              toHistory={() => {
                setShowHistoryDrawer(true);
              }}
            />
          )}
        </div>
      </Header>
      <DocumentTitle title={_l('审批流设置 - %0', name || '')} />
      {!isloading && noAuth && (
        <div className="w100 WhiteBG Absolute" style={{ top: 0, bottom: 0 }}>
          <ErrorState
            text={_l('权限不足，无法设置')}
            showBtn
            btnText={_l('返回')}
            callback={() => navigateToApp(worksheetId)}
          />
        </div>
      )}
      {!isloading && !noAuth && !approvalId && (
        <div className="w100 Absolute" style={{ top: 0, bottom: 0, backgroundColor: '#fbfbfb' }}>
          <ErrorState
            text={_l('绘制上图所示流程图，设定数据流转方式，即可搭建线上工作流')}
            showBtn
            btnText={_l('开始搭建')}
            iconClassName={'emptyBackgroud'}
            callback={() => {
              if (requestPending) return;
              requestPending = true;
              api
                .addApprovalProcess({
                  companyId,
                  worksheetId: worksheetId,
                  relationId: appId,
                  relationType: 2,
                  // startEventAppType: 1,
                  name: _l('%0 - 审批流程', name || ''),
                  explain: '',
                })
                .then(res => {
                  appManagement.addWorkflow({ projectId: res.companyId });
                  dispatch(getFlowInfo(res.id));
                  dispatch(getProcessById(res.id));
                  setworksheetInfo({ ...worksheetInfo, approvalId: res.id });
                })
                .always(() => {
                  requestPending = false;
                });
            }}
          />
        </div>
      )}
      {!isloading && !noAuth && approvalId && <EditApproval />}
      {!isloading && !noAuth && approvalId && <DrawerHistory {...historyProps} />}
    </div>
  );
}

FormApprovalSet.propTypes = {
  match: PropTypes.shape({}),
};

export default connect(state => state.workflow)(FormApprovalSet);
